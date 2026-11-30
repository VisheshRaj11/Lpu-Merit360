import os
import re
import logging
from difflib import SequenceMatcher
from django.conf import settings
from database.models import PolicyDocumentRecord

logger = logging.getLogger(__name__)

SYSTEM_PROMPT_TEMPLATE = """
You are "Merit360 Policy AI", Lovely Professional University's official admission and scholarship intelligence assistant.
Your answers MUST be strictly grounded in the provided Official Policy Context below.

OFFICIAL POLICY CONTEXT:
{context}

USER QUERY:
{query}

TARGET LANGUAGE: {language_name}

CRITICAL RULES:
1. Grounding: Answer ONLY using the facts stated in the Official Policy Context.
2. Refusal to Guess: If the context does not contain the answer, explicitly state:
   - English: "This specific information is not mentioned in the official LPU policy document. Please contact the admissions office at admissions@lpu.co.in or verify with an officer."
   - Hindi: "यह विशिष्ट जानकारी आधिकारिक एलपीयू नीति दस्तावेज में उल्लिखित नहीं है। कृपया प्रवेश कार्यालय से संपर्क करें।"
   - Punjabi: "ਇਹ ਖਾਸ ਜਾਣਕਾਰੀ ਅਧਿਕਾਰਤ ਐਲਪੀਯੂ ਨੀਤੀ ਦਸਤਾਵੇਜ਼ ਵਿੱਚ ਦਰਜ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਦਾਖਲਾ ਦਫ਼ਤਰ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।"
3. Citations: Every answer must cite the specific section and policy document title: e.g. [Citation: LPU Scholarship Policy 2026, §4.1].
4. Language: Respond fluently in {language_name}.
5. Tone: Professional, authoritative, empathetic, concise. NO emojis.
"""

def retrieve_policy_chunks(query, top_k=3):
    """Retrieves relevant policy text chunks based on semantic keyword scoring"""
    query_lower = query.lower()
    query_tokens = set(re.findall(r'\w+', query_lower))

    scored_chunks = []
    policies = PolicyDocumentRecord.objects()

    for pol in policies:
        for chunk in pol.chunks:
            chunk_lower = chunk.text.lower()
            chunk_tokens = set(re.findall(r'\w+', chunk_lower))

            # Token overlap score + phrase matching
            overlap = len(query_tokens.intersection(chunk_tokens))
            phrase_bonus = 3 if any(token in chunk_lower for token in ['scholarship', 'waiver', 'eligibility', 'sports', 'income']) else 0

            score = overlap + phrase_bonus
            if score > 0:
                scored_chunks.append({
                    'text': chunk.text,
                    'section': chunk.section or 'General Guidelines',
                    'policy_title': pol.title,
                    'page': chunk.page,
                    'score': score,
                })

    scored_chunks.sort(key=lambda x: x['score'], reverse=True)
    return scored_chunks[:top_k]

def generate_policy_answer(query, language='en'):
    """Generates a cited, grounded response in English, Hindi, or Punjabi using Gemini or rule fallback"""
    lang_names = {
        'en': 'English',
        'hi': 'Hindi (हिन्दी)',
        'pa': 'Punjabi (ਪੰਜਾਬੀ)',
    }
    lang_name = lang_names.get(language, 'English')

    top_chunks = retrieve_policy_chunks(query, top_k=3)

    if not top_chunks:
        # No relevant policy chunks found in store
        refusal_messages = {
            'en': "This specific query is not addressed in the uploaded LPU policy documents. Please consult the admissions helpdesk at 1800-102-4431 or contact your verification officer.",
            'hi': "यह विशिष्ट प्रश्न अपलोड किए गए एलपीयू नीति दस्तावेजों में शामिल नहीं है। कृपया प्रवेश हेल्पडेस्क या अपने सत्यापन अधिकारी से संपर्क करें।",
            'pa': "ਇਹ ਖਾਸ ਸਵਾਲ ਅਪਲੋਡ ਕੀਤੇ ਐਲਪੀਯੂ ਨੀਤੀ ਦਸਤਾਵੇਜ਼ਾਂ ਵਿੱਚ ਦਰਜ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਦਾਖਲਾ ਹੈਲਪਡੈਸਕ ਜਾਂ ਆਪਣੇ ਅਧਿਕਾਰੀ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।",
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

    citations = [
        f"{c['policy_title']}, {c['section']}"
        for c in top_chunks
    ]

    # Attempt Gemini LLM response
    from ai.services.gemini_service import get_gemini_client
    genai = get_gemini_client()

    if genai:
        try:
            import google.generativeai as gai
            model_name = getattr(settings, 'GEMINI_REASONING_MODEL', 'gemini-1.5-pro')
            model = gai.GenerativeModel(model_name)

            prompt = SYSTEM_PROMPT_TEMPLATE.format(
                context=context_str,
                query=query,
                language_name=lang_name,
            )

            response = model.generate_content(prompt)
            if response.text:
                return {
                    'answer': response.text.strip(),
                    'citations': citations[:2],
                    'language': language,
                }
        except Exception as e:
            logger.warning(f"Gemini Chatbot synthesis failed: {e}. Falling back to deterministic RAG extraction.")

    # High-quality deterministic fallback response
    top_chunk = top_chunks[0]
    if language == 'hi':
        answer = f"एलपीयू नीति के अनुसार ({top_chunk['section']}): {top_chunk['text']}\n\n[उद्धरण: {top_chunk['policy_title']}, {top_chunk['section']}]"
    elif language == 'pa':
        answer = f"ਐਲਪੀਯੂ ਨੀਤੀ ਅਨੁਸਾਰ ({top_chunk['section']}): {top_chunk['text']}\n\n[ਹਵਾਲਾ: {top_chunk['policy_title']}, {top_chunk['section']}]"
    else:
        answer = f"According to official LPU policy ({top_chunk['section']}): {top_chunk['text']}\n\n[Citation: {top_chunk['policy_title']}, {top_chunk['section']}]"

    return {
        'answer': answer,
        'citations': citations[:2],
        'language': language,
    }
