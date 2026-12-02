import os
import re
import math
import logging
from django.conf import settings
from database.models import (
    PolicyDocumentRecord,
    PolicyChunk,
    ExternalSchemeDocument,
    ApplicationDocument,
    StudentProfileDocument,
    DocumentRecord,
    ScholarshipResultRecord,
)

logger = logging.getLogger(__name__)

STOPWORDS = {
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'am', 'be', 'been', 'being',
    'in', 'on', 'at', 'to', 'for', 'of', 'by', 'with', 'from', 'as', 'and', 'or',
    'but', 'if', 'what', 'which', 'who', 'whom', 'how', 'when', 'where', 'why',
    'do', 'does', 'did', 'can', 'could', 'will', 'would', 'shall', 'should',
    'my', 'your', 'our', 'their', 'me', 'i', 'you', 'we', 'it', 'this', 'that',
    'these', 'those', 'have', 'has', 'had', 'about', 'into', 'any', 'get', 'tell',
}

SYSTEM_PROMPT_TEMPLATE = """
You are "Merit360 Policy AI", Lovely Professional University's official admission, verification, and scholarship intelligence assistant.
Answer the user's specific question directly and thoroughly using ONLY the Official Policy Context below (and, if relevant, the Applicant Profile Context for personalized guidance).

OFFICIAL POLICY CONTEXT:
{context}

APPLICANT PROFILE & UPLOADED DOCUMENT CONTEXT (for matching eligibility):
{applicant_context}

USER QUESTION:
{query}

TARGET LANGUAGE: {language_name}

CRITICAL RULES:
1. Direct Relevance: Answer ONLY what the user asked about, synthesizing exact numbers, slabs, percentages, rules, and procedures from the Official Policy Context. Never return an unrelated generic paragraph.
2. Profile Matching: If Applicant Profile Context shows the student's uploaded marks/documents/category/income, compare them against the retrieved policy rules when relevant. Note: never alter the deterministic rules engine output.
3. Refusal to Guess: If the Official Policy Context truly does not contain the answer to the specific topic asked, clearly say so in {language_name} and advise contacting the LPU admissions office (admissions@lpu.co.in).
4. Citations: Cite exact policy title and section inline, e.g. [Citation: LPU Admission & Scholarship Guidelines 2026, Clause 4.1].
5. Language & Tone: Respond fluently in {language_name}. Professional, clear, concise. NO emojis.
"""


def _embed_text(text, task_type="retrieval_document"):
    """Generates a vector embedding via Gemini gemini-embedding-001."""
    if not text or not text.strip():
        return []
    from ai.services.gemini_service import get_gemini_client
    genai = get_gemini_client()
    if not genai:
        return []

    for emb_model in ['models/gemini-embedding-001', 'models/gemini-embedding-2-preview']:
        try:
            res = genai.embed_content(
                model=emb_model,
                content=text[:4000],
                task_type=task_type,
            )
            vec = res.get('embedding') if isinstance(res, dict) else getattr(res, 'embedding', None)
            if vec and isinstance(vec, list):
                return [float(x) for x in vec]
        except Exception as e:
            logger.debug(f"Embedding failed on {emb_model}: {e}")
    return []


def _cosine_similarity(v1, v2):
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    dot = sum(a * b for a, b in zip(v1, v2))
    n1 = math.sqrt(sum(a * a for a in v1))
    n2 = math.sqrt(sum(b * b for b in v2))
    if n1 == 0.0 or n2 == 0.0:
        return 0.0
    return dot / (n1 * n2)


def chunk_policy_text(content_raw):
    """
    Splits policy text into meaningful semantic chunks by Clause/Section headings or paragraphs.
    Handles both double-newline paragraphs and single-newline clause lists.
    """
    text = (content_raw or '').strip()
    if not text:
        return []

    # First split on explicit Clause / Section / numbered headings if present
    blocks = re.split(r'\n{2,}|(?=\n(?:Clause|Section|Article|§)\s+[A-Za-z0-9.]+)', text, flags=re.IGNORECASE)
    cleaned_blocks = [b.strip() for b in blocks if len(b.strip()) >= 20]

    # If a single giant block was uploaded with single newlines, split by line groups
    if len(cleaned_blocks) <= 1 and len(text) > 500:
        lines = [ln.strip() for ln in text.split('\n') if ln.strip()]
        cleaned_blocks = []
        buf = []
        for ln in lines:
            buf.append(ln)
            if sum(len(x) for x in buf) >= 320:
                cleaned_blocks.append(' '.join(buf))
                buf = []
        if buf:
            cleaned_blocks.append(' '.join(buf))

    chunks = []
    for idx, para in enumerate(cleaned_blocks):
        first_line = para.split('\n')[0].strip()
        sec_match = re.search(r'^(?:Clause|Section|Article|§|\d+\.)\s*([^\n:]{2,70})', first_line, re.IGNORECASE)
        if sec_match:
            sec_title = first_line[:80]
        else:
            sec_title = f"Clause {idx + 1}"

        emb = _embed_text(f"{sec_title}\n{para}", task_type="retrieval_document")
        chunks.append(PolicyChunk(
            chunk_id=f"chunk_{idx + 1}",
            text=para,
            section=sec_title,
            page=(idx // 3) + 1,
            embedding=emb,
        ))
    return chunks


def ensure_default_policies_and_schemes():
    """
    Idempotently ensures demo admin policy documents and external schemes exist in the active database
    so RAG and scheme matching work immediately out of the box without wiping user data.
    """
    if PolicyDocumentRecord.objects.count() == 0:
        logger.info("No policy documents found in DB; seeding baseline LPU Admin Policy documents for RAG...")
        docs_spec = [
            {
                'title': 'LPU Admission & Scholarship Guidelines 2026',
                'category': 'SCHOLARSHIP',
                'content': """Clause 1.1: LPUNEST & Entrance Score Scholarship Slabs
Scholarship at Lovely Professional University is awarded deterministically using official entrance slabs. Slab 1 requires an entrance score of 90.0 or higher and grants a 50% tuition fee waiver. Slab 2 requires scores from 80.0 to 89.99 and grants a 40% waiver. Slab 3 requires scores from 70.0 to 79.99 and provides a 30% waiver. Slab 4 requires scores from 60.0 to 69.99 and provides a 20% waiver.

Clause 2.1: Stacking Class 12th Board Marks & Maximum Cap
Candidates can stack Class 12th board examination merit bonuses on top of their entrance score slab: 95% or above earns +15%, 90% to 94.9% earns +10%, and 80% to 89.9% earns +5%. Total cumulative university scholarship across all factors is strictly capped at a 60% maximum tuition fee waiver.

Clause 3.1: Financial Need & EWS Income Assistance
Applicants with an annual family income of ₹2,50,000 or less (verified via an official Tehsildar/Revenue Income Certificate) qualify for an additional +10% EWS assistance waiver. Families with annual income between ₹2,50,001 and ₹5,00,000 qualify for a +5% middle-income grant.

Clause 4.1: Sports, Cultural & Special Category Quotas
Verified International sports or cultural medalists qualify for +25%, National level participants/medalists qualify for +15%, State level representatives qualify for +10%, and District winners qualify for +5%. Wards of Defense/Paramilitary personnel receive +5%, and Single Girl Child or Orphan empowerment category students receive +5%, subject to the 60% institutional cap.

Clause 5.1: Semester Retention, CGPA & Attendance Renewal Criteria
To retain an awarded scholarship in Semesters 2 through 8, students must maintain a minimum CGPA of 8.5 for Slab 1, 8.0 for Slab 2, and 7.5 for Slab 3 or below. Students must also maintain at least 75% class attendance in every semester, pass all courses without active backlogs, and have zero disciplinary violations.
""",
            },
            {
                'title': 'LPU Document Verification & DigiLocker SOP 2026',
                'category': 'ADMISSION',
                'content': """Clause 6.1: Mandatory Admission Documents & Privacy Masking
Every applicant must upload Class 10th Marksheet, Class 12th Marksheet, Entrance Scorecard (LPUNEST/JEE/CUET), Government ID Proof (Aadhaar/PAN/Passport), and a clear Passport Photograph. Aadhaar numbers are automatically masked to XXXX-XXXX-1234 to ensure UIDAI privacy compliance.

Clause 6.2: Automated Multi-Signal Confidence Scoring & Officer Review
All uploaded files undergo a 5-signal inspection: visual sharpness & resolution, field extraction completeness, application form cross-validation, SHA-256 duplicate/tamper/face checks, and DigiLocker PKI verification. Documents scoring 85% or higher with zero flags are auto-verified (HIGH). Documents scoring 50% to 84% or showing name/DOB/marks discrepancies route to the Human Verification Officer Queue (MEDIUM). Blurry scans, mismatched document types, or duplicate files used across different applicants are auto-rejected (LOW) and must be re-uploaded cleanly.
""",
            },
        ]

        for spec in docs_spec:
            chunks = chunk_policy_text(spec['content'])
            PolicyDocumentRecord(
                title=spec['title'],
                category=spec['category'],
                version='2026-v1',
                content_raw=spec['content'].strip(),
                chunks=chunks,
            ).save()

    if ExternalSchemeDocument.objects.count() == 0:
        ExternalSchemeDocument(
            scheme_id='NSP-CENTRAL-SECTOR',
            name='Central Sector Scheme of Scholarships for College and University Students',
            provider='Ministry of Education, Government of India',
            description='National merit scholarship awarded to top 20th percentile students from higher secondary boards.',
            benefit_description='₹12,000 to ₹20,000 per annum direct bank transfer',
            min_marks_percentage=80.0,
            max_family_income=450000.0,
            eligible_categories=['ALL'],
            required_documents=['12th Marksheet', 'Income Certificate', 'Aadhaar Card'],
            apply_url='https://scholarships.gov.in',
            deadline='2026-10-31',
        ).save()
        ExternalSchemeDocument(
            scheme_id='RELIANCE-UG-SCHOLARSHIP',
            name='Reliance Foundation Undergraduate Scholarship',
            provider='Reliance Foundation',
            description='Prestigious scholarship for meritorious undergraduate students across all disciplines.',
            benefit_description='Up to ₹2,00,000 over duration of degree program',
            min_marks_percentage=85.0,
            max_family_income=1500000.0,
            eligible_categories=['ALL'],
            required_documents=['12th Marksheet', 'Family Income Proof', 'Admission Letter'],
            apply_url='https://scholarships.reliancefoundation.org',
            deadline='2026-11-15',
        ).save()
        ExternalSchemeDocument(
            scheme_id='PUNJAB-POST-MATRIC',
            name='Punjab Dr. Ambedkar Post Matric Scholarship Scheme',
            provider='Department of Social Justice, Punjab Government',
            description='Full fee reimbursement for Scheduled Caste students residing in Punjab state.',
            benefit_description='100% Tuition + Maintenance Allowance',
            min_marks_percentage=50.0,
            max_family_income=250000.0,
            eligible_categories=['SC'],
            required_documents=['Caste Certificate', 'Punjab Domicile', 'Income Certificate'],
            apply_url='https://scholarships.punjab.gov.in',
            deadline='2026-12-31',
        ).save()


SYNONYM_MAP = {
    'discount': ['waiver', 'scholarship', 'slab'],
    'concession': ['waiver', 'scholarship', 'ews'],
    'fees': ['tuition', 'waiver', 'scholarship'],
    'tuition': ['waiver', 'scholarship', 'slab'],
    'salary': ['income', 'ews', 'family'],
    'poor': ['ews', 'income', 'assistance'],
    'grade': ['cgpa', 'percentage', 'marks'],
    'present': ['attendance', '75%'],
    'army': ['defense', 'paramilitary'],
    'military': ['defense', 'paramilitary'],
    'aadhaar': ['id', 'masked', 'digilocker', 'verification'],
    'pan': ['id', 'verification', 'digilocker'],
    'blur': ['blurry', 'rejected', 're-upload'],
    'officer': ['review', 'human', 'discrepancies'],
    'athlete': ['sports', 'international', 'national', 'state'],
}


def _meaningful_tokens(text):
    tokens = set(re.findall(r'\w+', (text or '').lower()))
    base = {t for t in tokens if t not in STOPWORDS and len(t) > 1}
    expanded = set(base)
    for t in base:
        if t in SYNONYM_MAP:
            expanded.update(SYNONYM_MAP[t])
    return expanded


def retrieve_policy_chunks(query, top_k=5):
    """
    Retrieves the best matching policy chunks across ALL Admin-uploaded policy documents
    using hybrid Gemini vector cosine similarity + synonym-expanded keyword overlap.
    """
    ensure_default_policies_and_schemes()

    query_tokens = _meaningful_tokens(query)
    query_vec = _embed_text(query, task_type="retrieval_query")

    scored_chunks = []
    policies = list(PolicyDocumentRecord.objects())

    for pol in policies:
        for chunk in pol.chunks:
            chunk_text = chunk.text or ''
            section_text = chunk.section or 'General Guidelines'

            if query_vec and not chunk.embedding:
                emb = _embed_text(f"{section_text}\n{chunk_text}", task_type="retrieval_document")
                if emb:
                    chunk.embedding = emb
                    try:
                        pol.save()
                    except Exception:
                        pass

            sem_sim = _cosine_similarity(query_vec, chunk.embedding) if (query_vec and chunk.embedding) else 0.0

            chunk_tokens = set(re.findall(r'\w+', chunk_text.lower())) - STOPWORDS
            section_tokens = set(re.findall(r'\w+', section_text.lower())) - STOPWORDS
            title_tokens = set(re.findall(r'\w+', (pol.title or '').lower())) - STOPWORDS

            overlap_body = len(query_tokens & chunk_tokens)
            overlap_sec = len(query_tokens & section_tokens) * 2.0
            overlap_title = len(query_tokens & title_tokens) * 0.75

            kw_score = (overlap_body + overlap_sec + overlap_title) / max(1.0, len(query_tokens))
            hybrid_score = (sem_sim * 0.60) + (min(1.0, kw_score) * 0.40) if query_vec else kw_score

            scored_chunks.append({
                'text': chunk_text,
                'section': section_text,
                'policy_title': pol.title,
                'page': chunk.page,
                'score': round(hybrid_score, 4),
                'sem_sim': round(sem_sim, 4),
                'kw_hits': overlap_body + int(overlap_sec),
            })

    scored_chunks.sort(key=lambda x: x['score'], reverse=True)
    return scored_chunks[:top_k]


def _build_applicant_context(user):
    """Builds read-only context of the current user's uploaded docs & application to match against policies."""
    if not user or getattr(user, 'role', '') != 'STUDENT':
        return "No student-specific profile attached (general inquiry mode)."

    try:
        app = ApplicationDocument.objects(user_id=user.id).first()
        prof = StudentProfileDocument.objects(user_id=user.id).first()
        docs = list(DocumentRecord.objects(user_id=user.id))
        schol = ScholarshipResultRecord.objects(user_id=user.id).order_by('-created_at').first()

        lines = [f"Applicant Name: {user.full_name}"]
        if app:
            lines.append(
                f"Application Program: {app.program} | Exam: {app.entrance_exam_name} ({app.entrance_score}/100) | "
                f"10th: {app.class_10_percentage}% | 12th: {app.class_12_percentage}% | Sports Tier: {app.sports_tier} | "
                f"Defense: {app.defense_category} | Single Girl/Orphan: {app.orphan_or_single_girl}"
            )
        if prof:
            lines.append(f"Category: {prof.category} | Annual Family Income: ₹{prof.family_income:,.0f}")
        if schol:
            lines.append(f"Deterministic Engine Approved Waiver: {schol.final_percentage}% (Policy v{schol.rules_version})")
        if docs:
            doc_lines = []
            for d in docs[:6]:
                doc_lines.append(f"- {d.document_type}: {d.status} ({d.overall_confidence}% confidence, flags={d.flags})")
            lines.append("Uploaded Documents:\n" + "\n".join(doc_lines))

        return "\n".join(lines)
    except Exception as e:
        logger.debug(f"Applicant context lookup note: {e}")
        return "Applicant profile context unavailable."


def _get_candidate_reasoning_models():
    configured = getattr(settings, 'GEMINI_REASONING_MODEL', 'gemini-2.5-flash')
    candidates = []
    if configured and '1.5' not in configured and '2.5-pro' not in configured:
        candidates.append(configured)
    for fallback in ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-3.8-flash']:
        if fallback not in candidates:
            candidates.append(fallback)
    return candidates


def _smart_extractive_fallback(query, top_chunks, language):
    """Selects the exact matching sentences across top chunks rather than dumping chunk #1 blindly."""
    q_tokens = _meaningful_tokens(query)
    best_sentences = []
    for ch in top_chunks:
        sentences = re.split(r'(?<=[.!?])\s+', ch['text'])
        for s in sentences:
            s_clean = s.strip()
            if not s_clean:
                continue
            s_tokens = set(re.findall(r'\w+', s_clean.lower())) - STOPWORDS
            overlap = len(q_tokens & s_tokens)
            best_sentences.append((overlap, ch, s_clean))

    best_sentences.sort(key=lambda x: x[0], reverse=True)
    top_chunk = best_sentences[0][1] if best_sentences and best_sentences[0][0] > 0 else top_chunks[0]
    selected_text = " ".join(x[2] for x in best_sentences[:3]) if best_sentences else top_chunk['text']

    if language == 'hi':
        return f"एलपीयू नीति के अनुसार ({top_chunk['section']}): {selected_text}\n\n[उद्धरण: {top_chunk['policy_title']}, {top_chunk['section']}]"
    if language == 'pa':
        return f"ਐਲਪੀਯੂ ਨੀਤੀ ਅਨੁਸਾਰ ({top_chunk['section']}): {selected_text}\n\n[ਹਵਾਲਾ: {top_chunk['policy_title']}, {top_chunk['section']}]"
    return f"According to {top_chunk['policy_title']} ({top_chunk['section']}): {selected_text}\n\n[Citation: {top_chunk['policy_title']}, {top_chunk['section']}]"


def generate_policy_answer(query, language='en', user=None):
    """Generates a cited, grounded response in English, Hindi, or Punjabi using vector RAG + Gemini."""
    lang_names = {
        'en': 'English',
        'hi': 'Hindi (हिन्दी)',
        'pa': 'Punjabi (ਪੰਜਾਬੀ)',
    }
    lang_name = lang_names.get(language, 'English')

    top_chunks = retrieve_policy_chunks(query, top_k=5)
    lower_q = (query or '').strip().lower()
    is_personal_or_summary = any(
        kw in lower_q
        for kw in ['my ', 'i ', 'am i', 'eligible', 'policy', 'policies', 'summary', 'help', 'hi', 'hello', 'scholarship']
    )

    if not top_chunks or (
        not is_personal_or_summary
        and top_chunks[0]['score'] < 0.25
        and top_chunks[0].get('sem_sim', 0) < 0.48
        and top_chunks[0].get('kw_hits', 0) == 0
    ):
        refusal_messages = {
            'en': "This specific topic is not covered in the uploaded LPU policy documents. Please contact the admissions office at admissions@lpu.co.in or 1800-102-4431 for official clarification.",
            'hi': "यह विशिष्ट विषय अपलोड किए गए एलपीयू नीति दस्तावेजों में शामिल नहीं है। कृपया आधिकारिक स्पष्टीकरण के लिए admissions@lpu.co.in पर संपर्क करें।",
            'pa': "ਇਹ ਖਾਸ ਵਿਸ਼ਾ ਅਪਲੋਡ ਕੀਤੇ ਐਲਪੀਯੂ ਨੀਤੀ ਦਸਤਾਵੇਜ਼ਾਂ ਵਿੱਚ ਦਰਜ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਅਧਿਕਾਰਤ ਸਪਸ਼ਟੀਕਰਨ ਲਈ admissions@lpu.co.in 'ਤੇ ਸੰਪਰਕ ਕਰੋ।",
        }
        return {
            'answer': refusal_messages.get(language, refusal_messages['en']),
            'citations': [],
            'language': language,
        }

    context_str = "\n\n".join([
        f"[{c['policy_title']} - {c['section']} (Page {c['page']})]:\n{c['text']}"
        for c in top_chunks
    ])

    citations = []
    for c in top_chunks[:3]:
        cite = f"{c['policy_title']}, {c['section']}"
        if cite not in citations:
            citations.append(cite)

    applicant_context = _build_applicant_context(user)

    from ai.services.gemini_service import get_gemini_client
    genai = get_gemini_client()

    if genai:
        prompt = SYSTEM_PROMPT_TEMPLATE.format(
            context=context_str,
            applicant_context=applicant_context,
            query=query,
            language_name=lang_name,
        )
        for model_name in _get_candidate_reasoning_models():
            try:
                import google.generativeai as gai
                model = gai.GenerativeModel(model_name)
                response = model.generate_content(prompt, request_options={'timeout': 20})
                if response.text:
                    return {
                        'answer': response.text.strip(),
                        'citations': citations[:2],
                        'language': language,
                    }
            except Exception as e:
                logger.warning(f"Gemini Chatbot synthesis failed on {model_name}: {e}")

    return {
        'answer': _smart_extractive_fallback(query, top_chunks, language),
        'citations': citations[:2],
        'language': language,
    }
