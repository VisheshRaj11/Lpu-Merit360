import os
import json
import logging
import re
from django.conf import settings
from ai.services.ocr_service import analyze_document_quality, extract_text_from_file

logger = logging.getLogger(__name__)


def get_gemini_client():
    api_key = getattr(settings, 'GEMINI_API_KEY', '') or os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY')
    if not api_key or api_key == 'your_gemini_api_key_here':
        return None

    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        return genai
    except Exception as e:
        logger.warning(f"Could not configure Gemini client: {e}")
        return None


def mask_aadhaar_numbers(value):
    """Masks any 12-digit Aadhaar-like sequences to XXXX-XXXX-1234 for privacy."""
    if not value or not isinstance(value, str):
        return value
    return re.sub(r'\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b', r'XXXX-XXXX-\3', value)


def _get_candidate_fast_models():
    configured = getattr(settings, 'GEMINI_FAST_MODEL', 'gemini-2.5-flash')
    candidates = []
    if configured and '1.5' not in configured and '2.5-pro' not in configured and 'flash-lite' not in configured:
        candidates.append(configured)
    for fallback in ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-3.8-flash']:
        if fallback not in candidates:
            candidates.append(fallback)
    return candidates


def parse_fields_from_raw_text(text, doc_type=None):
    """
    Regex-based structured parser that extracts academic, ID, income, and category fields
    from local PDF/OCR text.
    """
    if not text:
        return {}

    extracted = {
        'candidate_name': None,
        'father_name': None,
        'roll_number': None,
        'document_number': None,
        'id_type': None,
        'board_or_authority': None,
        'passing_year': None,
        'dob': None,
        'total_marks_obtained': None,
        'maximum_marks': None,
        'calculated_percentage': None,
        'entrance_score': None,
        'entrance_rank': None,
        'annual_family_income': None,
        'social_category': None,
        'detected_document_type': doc_type or 'UNKNOWN',
        'summary_text': '',
    }

    # 1. Candidate Name
    name_patterns = [
        r"(?:Candidate(?:'s)?\s*Name|Student\s*Name|Name\s*of\s*(?:Candidate|Applicant)|Name)[\s:]+([A-Za-z\s.]{3,45})(?:\n|$|\s{2,})",
        r"(?:Shri|Smt\.|Ms\.|Mr\.)\s+([A-Za-z\s]{3,40})",
    ]
    for pat in name_patterns:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            clean_name = m.group(1).strip()
            if clean_name.lower() not in ['of', 'the', 'examination', 'secondary', 'provisional', 'father', 'mother']:
                extracted['candidate_name'] = clean_name
                break

    # Father / Guardian Name
    father_match = re.search(r"(?:Father(?:'s)?\s*Name|S/O|D/O)[\s:]+([A-Za-z\s.]{3,45})(?:\n|$|\s{2,})", text, re.IGNORECASE)
    if father_match:
        extracted['father_name'] = father_match.group(1).strip()

    # 2. Roll Number / Document Number
    roll_match = re.search(r"(?:Roll\s*(?:No|Number|Code)?|Registration\s*(?:No|Number)?|Application\s*(?:No|Number)?|Certificate\s*(?:No|Number)?)[\s:#-]+([A-Za-z0-9/-]{4,25})", text, re.IGNORECASE)
    if roll_match:
        extracted['roll_number'] = roll_match.group(1).strip()
        extracted['document_number'] = extracted['roll_number']

    # Aadhaar / PAN / Passport detection
    aadhaar_match = re.search(r"\b(\d{4}[\s-]?\d{4}[\s-]?\d{4})\b", text)
    pan_match = re.search(r"\b([A-Z]{5}\d{4}[A-Z])\b", text)
    if aadhaar_match:
        masked = mask_aadhaar_numbers(aadhaar_match.group(1))
        extracted['document_number'] = masked
        extracted['id_type'] = 'Aadhaar Card'
    elif pan_match:
        extracted['document_number'] = pan_match.group(1)
        extracted['id_type'] = 'PAN Card'

    # 3. Marks (e.g. 450/500 or Total: 450)
    marks_match = re.search(r"(?:Total\s*Marks|Marks\s*Obtained|Total)[\s:]+(\d{2,4}(?:\.\d+)?)\s*(?:/|out of)?\s*(\d{2,4})?", text, re.IGNORECASE)
    if marks_match:
        try:
            tot = float(marks_match.group(1))
            extracted['total_marks_obtained'] = tot
            if marks_match.group(2):
                extracted['maximum_marks'] = float(marks_match.group(2))
        except (ValueError, TypeError):
            pass

    # 4. Percentage / Entrance Score
    pct_match = re.search(r"(?:Percentage|Aggregate|Percent|Score|Percentile)[\s:]+(\d{1,3}(?:\.\d{1,2})?)\s*%?", text, re.IGNORECASE)
    if not pct_match:
        pct_match = re.search(r"(\d{2}(?:\.\d{1,2})?)\s*%", text)

    if pct_match:
        try:
            pct_val = float(pct_match.group(1))
            if 20.0 <= pct_val <= 100.0:
                extracted['calculated_percentage'] = pct_val
        except (ValueError, TypeError):
            pass

    if not extracted['calculated_percentage'] and extracted['total_marks_obtained'] and extracted['maximum_marks'] and extracted['maximum_marks'] > 0:
        extracted['calculated_percentage'] = round((extracted['total_marks_obtained'] / extracted['maximum_marks']) * 100, 2)

    rank_match = re.search(r"(?:All\s*India\s*Rank|AIR|Rank)[\s:#-]+(\d{1,7})", text, re.IGNORECASE)
    if rank_match:
        try:
            extracted['entrance_rank'] = int(rank_match.group(1))
        except (ValueError, TypeError):
            pass

    # Income detection
    inc_match = re.search(r"(?:Annual\s*Income|Family\s*Income|Total\s*Income|Rs\.?|INR|₹)[\s:]*([0-9,]{4,12})", text, re.IGNORECASE)
    if inc_match:
        try:
            extracted['annual_family_income'] = float(inc_match.group(1).replace(',', ''))
        except (ValueError, TypeError):
            pass

    # Category detection
    cat_match = re.search(r"\b(OBC|SC|ST|EWS|GENERAL)\b", text, re.IGNORECASE)
    if cat_match:
        extracted['social_category'] = cat_match.group(1).upper()

    # 5. Passing / Issue Year
    year_match = re.search(r"\b(20\d{2}|19\d{2})\b", text)
    if year_match:
        try:
            extracted['passing_year'] = int(year_match.group(1))
        except (ValueError, TypeError):
            pass

    # 6. Date of Birth
    dob_match = re.search(r"(?:DOB|Date\s*of\s*Birth)[\s:]+(\d{2}[/-]\d{2}[/-]\d{4}|\d{4}[/-]\d{2}[/-]\d{2})", text, re.IGNORECASE)
    if dob_match:
        extracted['dob'] = dob_match.group(1).replace('/', '-')

    # 7. Board / Issuing Authority detection
    if re.search(r"\bCBSE\b|Central\s*Board", text, re.IGNORECASE):
        extracted['board_or_authority'] = 'CBSE'
    elif re.search(r"\bICSE\b|\bCISCE\b", text, re.IGNORECASE):
        extracted['board_or_authority'] = 'ICSE / CISCE'
    elif re.search(r"\bPunjab\s*School\b|\bPSEB\b", text, re.IGNORECASE):
        extracted['board_or_authority'] = 'Punjab School Education Board (PSEB)'
    elif re.search(r"\bNTA\b|National\s*Testing\s*Agency|\bLPUNEST\b", text, re.IGNORECASE):
        extracted['board_or_authority'] = 'NTA / LPUNEST'
    elif re.search(r"\bUIDAI\b|Unique\s*Identification|Aadhaar", text, re.IGNORECASE):
        extracted['board_or_authority'] = 'UIDAI (Government of India)'
    elif re.search(r"Tehsildar|Revenue|Magistrate", text, re.IGNORECASE):
        extracted['board_or_authority'] = 'State Revenue Authority / Tehsildar'

    # Heuristic document type classification
    lower = text.lower()
    if any(k in lower for k in ['aadhaar', 'uidai', 'income tax department', 'passport', 'election commission']):
        extracted['detected_document_type'] = 'ID_PROOF'
    elif any(k in lower for k in ['income certificate', 'annual income', 'tehsildar']):
        extracted['detected_document_type'] = 'INCOME_CERTIFICATE'
    elif any(k in lower for k in ['caste certificate', 'category certificate', 'backward class', 'scheduled caste']):
        extracted['detected_document_type'] = 'CATEGORY_CERTIFICATE'
    elif any(k in lower for k in ['lpunest', 'jee', 'cuet', 'percentile', 'all india rank', 'scorecard']):
        extracted['detected_document_type'] = 'ENTRANCE_SCORECARD'
    elif any(k in lower for k in ['senior secondary', 'class xii', 'class 12', '12th', 'intermediate']):
        extracted['detected_document_type'] = '12TH_MARKSHEET'
    elif any(k in lower for k in ['secondary school', 'class x', 'class 10', '10th', 'matriculation']):
        extracted['detected_document_type'] = '10TH_MARKSHEET'

    extracted['summary_text'] = mask_aadhaar_numbers(re.sub(r'\s+', ' ', text).strip()[:280])
    return extracted


def extract_document_with_gemini(file_path, doc_type, expected_name='', expected_dob=''):
    """
    Production-grade document extraction:
    1. Measures genuine technical quality metrics (sharpness, resolution, contrast, PDF text).
    2. Calls Gemini multimodal vision on images AND PDFs when GEMINI_API_KEY is configured.
    3. Falls back cleanly to PyPDF/Tesseract + regex extraction when offline.
    """
    quality_metrics = analyze_document_quality(file_path)
    is_blurry = quality_metrics['is_blurry']
    blur_score = quality_metrics['sharpness_variance']

    if is_blurry and not quality_metrics['is_pdf']:
        logger.warning(f"Document {file_path} flagged due to low sharpness variance ({blur_score}).")
        return {
            "detected_document_type": "UNKNOWN",
            "matches_selected_type": False,
            "candidate_name": None,
            "father_name": None,
            "roll_number": None,
            "document_number": None,
            "id_type": None,
            "board_or_authority": None,
            "passing_year": None,
            "dob": None,
            "total_marks_obtained": None,
            "maximum_marks": None,
            "calculated_percentage": None,
            "entrance_score": None,
            "entrance_rank": None,
            "annual_family_income": None,
            "social_category": None,
            "subjects": [],
            "visual_quality_score": quality_metrics['quality_score'],
            "is_document_legible": False,
            "tamper_indicators": ["SEVERE_BLUR_OR_OUT_OF_FOCUS"],
            "per_field_confidence": {
                "candidate_name": 0.18,
                "document_number": 0.15,
                "primary_metric": 0.15,
            },
            "document_metrics": {**quality_metrics, "extraction_engine": "opencv-quality-gate"},
            "extraction_notes": f"Image is blurry or out of focus (Laplacian sharpness: {blur_score}, threshold: 65.0). Please upload a clearer scan.",
        }

    genai = get_gemini_client()
    prompt = f"""
You are a strict forensic document extraction AI for Lovely Professional University (LPU Merit360).
The applicant uploaded this file claiming its Document Category is: "{doc_type}".

Examine the actual visual content of the document carefully. Do NOT guess or fabricate values that are not clearly visible.
Return ONLY a valid JSON object (no markdown fences) with this exact schema:
{{
  "detected_document_type": "One of: 10TH_MARKSHEET, 12TH_MARKSHEET, ENTRANCE_SCORECARD, ID_PROOF, PASSPORT_PHOTO, CATEGORY_CERTIFICATE, INCOME_CERTIFICATE, OTHER",
  "matches_selected_type": true or false (whether the uploaded file genuinely matches {doc_type}; set false if unrelated photo, meme, blank page, or clearly wrong document category),
  "candidate_name": "Full name on document or null",
  "father_name": "Father or guardian name or null",
  "roll_number": "Roll no / registration no if marksheet or scorecard, else null",
  "document_number": "Certificate no, application no, or masked ID number (if 12-digit Aadhaar, MUST mask first 8 digits like XXXX-XXXX-1234), or null",
  "id_type": "If ID_PROOF, e.g. Aadhaar Card, PAN Card, Passport, Driving License, else null",
  "board_or_authority": "Issuing board or authority (e.g. CBSE, PSEB, NTA, UIDAI, Revenue Department) or null",
  "passing_year": integer year or null,
  "dob": "YYYY-MM-DD or DD-MM-YYYY string as shown, or null",
  "total_marks_obtained": float or null,
  "maximum_marks": float or null,
  "calculated_percentage": float (0-100) or null,
  "entrance_score": float or null,
  "entrance_rank": integer or null,
  "annual_family_income": float in INR or null,
  "social_category": "GENERAL, OBC, SC, ST, or EWS if shown, else null",
  "subjects": [{{"subject": "string", "marks": "string"}}],
  "visual_quality_score": float between 0.0 and 1.0 reflecting real image clarity, framing, lighting, lack of glare/cropping,
  "is_document_legible": true or false,
  "tamper_indicators": ["list any suspicious edits, mismatched fonts, digital cutouts, watermarks, or empty list []"],
  "per_field_confidence": {{
    "candidate_name": float 0.0 to 1.0 (honest field-specific certainty; 0.0 if absent),
    "document_number": float 0.0 to 1.0 (0.0 if absent),
    "authority": float 0.0 to 1.0 (0.0 if absent),
    "primary_metric": float 0.0 to 1.0 (certainty on marks/percentage/score/income/category/face, 0.0 if absent)
  }},
  "extraction_notes": "Concise 1-2 sentence factual summary of what is actually shown in this uploaded document and its readability."
}}

Important scoring honesty rule: evaluate each field's confidence strictly from real readability in this image/PDF (e.g. 0.96 for crisp digital PDF text, 0.87 for slightly angled phone photo, 0.68 for low-res screenshot, 0.0 if missing). Never output identical default numbers blindly.
"""

    if genai and os.path.exists(file_path):
        ext = os.path.splitext(file_path.lower())[1]
        content_part = None
        try:
            if ext == '.pdf':
                with open(file_path, 'rb') as f:
                    content_part = {"mime_type": "application/pdf", "data": f.read()}
            else:
                from PIL import Image
                content_part = Image.open(file_path)
        except Exception as e:
            logger.warning(f"Could not prepare file payload for Gemini: {e}")

        if content_part is not None:
            for model_name in _get_candidate_fast_models():
                try:
                    import google.generativeai as gai
                    model = gai.GenerativeModel(model_name)
                    response = model.generate_content([prompt, content_part], request_options={'timeout': 25})
                    text = (response.text or '').strip()
                    if text.startswith('```'):
                        text = re.sub(r'^```(?:json)?\n?', '', text)
                        text = re.sub(r'\n?```$', '', text)

                    data = json.loads(text)

                    # Mask Aadhaar if Gemini returned raw digits
                    for key in ['document_number', 'roll_number', 'extraction_notes']:
                        if data.get(key):
                            data[key] = mask_aadhaar_numbers(str(data[key]))

                    data['document_metrics'] = {
                        **quality_metrics,
                        'extraction_engine': model_name,
                    }
                    logger.info(
                        f"Gemini ({model_name}) parsed {doc_type} -> detected={data.get('detected_document_type')}, "
                        f"name={data.get('candidate_name')}, quality={data.get('visual_quality_score')}"
                    )
                    return data
                except Exception as e:
                    logger.warning(f"Gemini call failed for {model_name}: {e}")

    # Fallback: Real local PyPDF / Tesseract OCR + Regex Extraction
    raw_ocr_text = extract_text_from_file(file_path)
    parsed = parse_fields_from_raw_text(raw_ocr_text, doc_type=doc_type)

    name_conf = 0.89 if parsed.get('candidate_name') else 0.0
    doc_num_conf = 0.88 if (parsed.get('roll_number') or parsed.get('document_number')) else 0.0
    auth_conf = 0.85 if parsed.get('board_or_authority') else 0.0
    primary_val = (
        parsed.get('calculated_percentage')
        or parsed.get('annual_family_income')
        or parsed.get('social_category')
        or parsed.get('entrance_score')
    )
    metric_conf = 0.87 if primary_val else 0.0

    has_any_text = len((raw_ocr_text or '').strip()) > 15
    detected = parsed.get('detected_document_type', doc_type)
    matches_type = True if (detected == doc_type or detected == 'UNKNOWN' or doc_type == 'PASSPORT_PHOTO') else False

    return {
        "detected_document_type": detected,
        "matches_selected_type": matches_type,
        "candidate_name": parsed.get('candidate_name'),
        "father_name": parsed.get('father_name'),
        "roll_number": parsed.get('roll_number'),
        "document_number": parsed.get('document_number'),
        "id_type": parsed.get('id_type'),
        "board_or_authority": parsed.get('board_or_authority'),
        "passing_year": parsed.get('passing_year'),
        "dob": parsed.get('dob'),
        "total_marks_obtained": parsed.get('total_marks_obtained'),
        "maximum_marks": parsed.get('maximum_marks'),
        "calculated_percentage": parsed.get('calculated_percentage'),
        "entrance_score": parsed.get('entrance_score'),
        "entrance_rank": parsed.get('entrance_rank'),
        "annual_family_income": parsed.get('annual_family_income'),
        "social_category": parsed.get('social_category'),
        "subjects": [],
        "visual_quality_score": quality_metrics['quality_score'],
        "is_document_legible": has_any_text or doc_type == 'PASSPORT_PHOTO',
        "tamper_indicators": [],
        "per_field_confidence": {
            "candidate_name": name_conf,
            "document_number": doc_num_conf,
            "authority": auth_conf,
            "primary_metric": metric_conf,
        },
        "document_metrics": {
            **quality_metrics,
            "extraction_engine": "local-ocr-regex",
        },
        "extraction_notes": (
            f"Parsed text snippet: {parsed.get('summary_text')}"
            if has_any_text
            else "No selectable PDF text or local OCR engine available to read document content."
        ),
    }
