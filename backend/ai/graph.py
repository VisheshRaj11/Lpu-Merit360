import os
import logging
from typing import TypedDict, List, Dict, Any, Optional
from difflib import SequenceMatcher

from langgraph.graph import StateGraph, END

from database.models import (
    DocumentRecord,
    ApplicationDocument,
    StudentProfileDocument,
    VerificationRunRecord,
    AuditLogRecord,
    NotificationRecord,
)
from ai.services.ocr_service import preprocess_image, analyze_document_quality
from ai.services.gemini_service import extract_document_with_gemini
from ai.services.face_match import FaceMatchService
from ai.services.digilocker_mock import DigiLockerAuthenticityService

logger = logging.getLogger(__name__)


class VerificationState(TypedDict):
    document_id: str
    user_id: str
    application_id: str
    file_path: str
    file_name: str
    file_hash: str
    doc_type: str
    application_data: Dict[str, Any]
    quality_metrics: Dict[str, Any]
    preprocessed_path: Optional[str]
    extracted_data: Dict[str, Any]
    per_field_confidence: Dict[str, float]
    validation_results: Dict[str, Any]
    integrity_results: Dict[str, Any]
    authenticity_results: Dict[str, Any]
    face_match_results: Dict[str, Any]
    scoring_breakdown: Dict[str, Any]
    overall_confidence: float
    flags: List[str]
    routing_decision: str  # 'HIGH', 'MEDIUM', 'LOW'
    ai_summary: str
    rejection_reason: str
    nodes_executed: List[str]


# Expected key fields per document type for completeness scoring
EXPECTED_FIELDS_BY_TYPE = {
    '10TH_MARKSHEET': ['candidate_name', 'roll_number', 'board_or_authority', 'calculated_percentage', 'passing_year'],
    '12TH_MARKSHEET': ['candidate_name', 'roll_number', 'board_or_authority', 'calculated_percentage', 'passing_year'],
    'ENTRANCE_SCORECARD': ['candidate_name', 'roll_number', 'board_or_authority', 'calculated_percentage'],
    'ID_PROOF': ['candidate_name', 'document_number', 'dob'],
    'PASSPORT_PHOTO': [],
    'CATEGORY_CERTIFICATE': ['candidate_name', 'social_category', 'board_or_authority'],
    'INCOME_CERTIFICATE': ['candidate_name', 'annual_family_income', 'board_or_authority'],
}


def _normalize_dob(val: Optional[str]) -> str:
    if not val:
        return ''
    digits = ''.join(ch for ch in str(val) if ch.isdigit())
    return digits


# ========================================================
# 1. Intake and Classification Node
# ========================================================
def node_intake_and_classification(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('INTAKE_AND_CLASSIFICATION')

    flags = list(state.get('flags', []))
    file_path = state['file_path']
    file_name = os.path.basename(file_path).lower()

    valid_exts = ['.jpg', '.jpeg', '.png', '.pdf']
    _, ext = os.path.splitext(file_name)
    if ext not in valid_exts:
        flags.append('INVALID_FILE_EXTENSION')

    file_size = os.path.getsize(file_path) if os.path.exists(file_path) else 0
    if file_size == 0 or file_size > 15 * 1024 * 1024:
        flags.append('FILE_SIZE_EXCEEDED')

    return {
        'nodes_executed': nodes,
        'flags': flags,
    }


# ========================================================
# 2. Preprocessing & Quality Telemetry Node
# ========================================================
def node_preprocessing(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('PREPROCESSING')

    file_path = state['file_path']
    quality_metrics = analyze_document_quality(file_path)
    preprocess_image(file_path)

    return {
        'nodes_executed': nodes,
        'quality_metrics': quality_metrics,
        'preprocessed_path': file_path,
    }


# ========================================================
# 3. Text Extraction Node (Gemini Multimodal + Local OCR)
# ========================================================
def node_text_extraction(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('TEXT_EXTRACTION')

    app_data = state.get('application_data', {})
    expected_name = app_data.get('candidate_name', '')
    expected_dob = app_data.get('dob', '')

    extraction = extract_document_with_gemini(
        file_path=state['file_path'],
        doc_type=state['doc_type'],
        expected_name=expected_name,
        expected_dob=expected_dob,
    )

    per_field = extraction.get('per_field_confidence', {})
    flags = list(state.get('flags', []))

    if not extraction.get('is_document_legible', True):
        flags.append('DOCUMENT_ILLEGIBLE_OR_BLURRY')

    # Check if detected document category contradicts user's selected doc_type
    detected_type = (extraction.get('detected_document_type') or '').upper()
    matches_selected = extraction.get('matches_selected_type', True)
    selected_type = state['doc_type']

    if matches_selected is False and detected_type not in ('', 'UNKNOWN'):
        flags.append('DOCUMENT_TYPE_MISMATCH')
    elif detected_type not in ('', 'UNKNOWN', selected_type):
        # Allow minor flexibility between 10th/12th only when matches_selected is True
        if detected_type == 'OTHER' or (detected_type in EXPECTED_FIELDS_BY_TYPE and detected_type != selected_type):
            flags.append('DOCUMENT_TYPE_MISMATCH')

    tamper_list = extraction.get('tamper_indicators') or []
    if tamper_list and 'SEVERE_BLUR_OR_OUT_OF_FOCUS' not in tamper_list:
        flags.append('TAMPER_OR_EDIT_SUSPECTED')

    return {
        'nodes_executed': nodes,
        'extracted_data': extraction,
        'per_field_confidence': per_field,
        'flags': flags,
    }


# ========================================================
# 4. Cross-Validation Node (vs Application Form)
# ========================================================
def node_validation(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('VALIDATION')

    extracted = state.get('extracted_data', {})
    app_data = state.get('application_data', {})
    doc_type = state['doc_type']
    flags = list(state.get('flags', []))
    validation_notes = []

    # 1. Candidate Name Fuzzy Match
    extracted_name = (extracted.get('candidate_name') or '').strip().lower()
    expected_name = (app_data.get('candidate_name') or '').strip().lower()

    name_match_ratio = None
    if doc_type != 'PASSPORT_PHOTO':
        if extracted_name and expected_name:
            name_match_ratio = round(SequenceMatcher(None, extracted_name, expected_name).ratio(), 3)
            # Also handle partial token matches (e.g. Middle name omitted)
            ext_tokens = set(extracted_name.split())
            exp_tokens = set(expected_name.split())
            if ext_tokens and exp_tokens:
                token_overlap = len(ext_tokens & exp_tokens) / max(len(ext_tokens), len(exp_tokens))
                name_match_ratio = max(name_match_ratio, round(token_overlap, 3))

            if name_match_ratio < 0.72:
                flags.append('NAME_MISMATCH')
                validation_notes.append(
                    f"Name discrepancy: Document shows '{extracted.get('candidate_name')}', "
                    f"while account/application is registered as '{app_data.get('candidate_name')}'."
                )
        elif expected_name and not extracted_name and extracted.get('is_document_legible', True):
            name_match_ratio = 0.55
            validation_notes.append("Candidate name could not be isolated on document for cross-check.")

    # 2. Arithmetic verification on marksheet
    tot_marks = extracted.get('total_marks_obtained')
    max_marks = extracted.get('maximum_marks')
    pct = extracted.get('calculated_percentage')
    arithmetic_ok = True

    if tot_marks and max_marks and float(max_marks) > 0 and pct:
        expected_pct = (float(tot_marks) / float(max_marks)) * 100.0
        if abs(expected_pct - float(pct)) > 2.5:
            arithmetic_ok = False
            flags.append('ARITHMETIC_INCONSISTENCY')
            validation_notes.append(
                f"Arithmetic mismatch: {tot_marks}/{max_marks} computes to {expected_pct:.1f}%, "
                f"but document states {pct}%."
            )

    # 3. Cross-check marks/score against Student Application Form
    marks_match_score = None
    if doc_type == '12TH_MARKSHEET' and pct and app_data.get('class_12_percentage', 0) > 0:
        diff = abs(float(pct) - float(app_data['class_12_percentage']))
        marks_match_score = max(0.0, 1.0 - (diff / 25.0))
        if diff > 2.5:
            flags.append('MARKS_MISMATCH_WITH_APPLICATION')
            validation_notes.append(
                f"Class 12th percentage on document ({pct}%) differs from application ({app_data['class_12_percentage']}%)."
            )
    elif doc_type == '10TH_MARKSHEET' and pct and app_data.get('class_10_percentage', 0) > 0:
        diff = abs(float(pct) - float(app_data['class_10_percentage']))
        marks_match_score = max(0.0, 1.0 - (diff / 25.0))
        if diff > 2.5:
            flags.append('MARKS_MISMATCH_WITH_APPLICATION')
            validation_notes.append(
                f"Class 10th percentage on document ({pct}%) differs from application ({app_data['class_10_percentage']}%)."
            )
    elif doc_type == 'ENTRANCE_SCORECARD' and (extracted.get('entrance_score') or pct) and app_data.get('entrance_score', 0) > 0:
        doc_score = float(extracted.get('entrance_score') or pct)
        app_score = float(app_data['entrance_score'])
        diff = abs(doc_score - app_score)
        marks_match_score = max(0.0, 1.0 - (diff / 25.0))
        if diff > 3.0:
            flags.append('MARKS_MISMATCH_WITH_APPLICATION')
            validation_notes.append(
                f"Entrance score on document ({doc_score}) differs from application ({app_score})."
            )

    # 4. Date of Birth Cross-Check
    dob_match = None
    if extracted.get('dob') and app_data.get('dob'):
        ext_dob = _normalize_dob(extracted.get('dob'))
        app_dob = _normalize_dob(app_data.get('dob'))
        if ext_dob and app_dob:
            if ext_dob == app_dob:
                dob_match = True
            else:
                # Handle DDMMYYYY vs YYYYMMDD ordering
                if len(ext_dob) == 8 and len(app_dob) == 8 and (ext_dob[:4] == app_dob[4:] and ext_dob[4:] == app_dob[:4]):
                    dob_match = True
                elif ext_dob[-4:] == app_dob[-4:] and (ext_dob[:4] == app_dob[2:6] or ext_dob[:2] == app_dob[-2:]):
                    dob_match = True
                else:
                    dob_match = False
                    flags.append('DOB_MISMATCH')
                    validation_notes.append(
                        f"DOB discrepancy: Document has '{extracted.get('dob')}', application has '{app_data.get('dob')}'."
                    )

    return {
        'nodes_executed': nodes,
        'flags': flags,
        'validation_results': {
            'name_match_ratio': name_match_ratio,
            'marks_match_score': round(marks_match_score, 3) if marks_match_score is not None else None,
            'dob_match': dob_match,
            'arithmetic_ok': arithmetic_ok,
            'validation_notes': validation_notes,
        }
    }


# ========================================================
# 5. Integrity Checks Node (Duplicates, Tampering, Face Match)
# ========================================================
def node_integrity_checks(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('INTEGRITY_CHECKS')

    file_hash = state['file_hash']
    user_id = state['user_id']
    extracted = state.get('extracted_data', {})
    quality_metrics = state.get('quality_metrics', {})
    flags = list(state.get('flags', []))

    integrity_report = {
        'duplicate_detected': False,
        'tamper_flag': 'TAMPER_OR_EDIT_SUSPECTED' in flags,
        'low_resolution_flag': False,
    }

    # 1. SHA-256 duplicate detection across different applicant records in MongoDB
    try:
        dup = DocumentRecord.objects(file_hash=file_hash, user_id__ne=user_id).first()
        if dup:
            flags.append('DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS')
            integrity_report['duplicate_detected'] = True
            integrity_report['duplicate_owner_app'] = dup.application_id
    except Exception as e:
        logger.warning(f"Duplicate hash check query note: {e}")

    # Resolution check for images
    if not quality_metrics.get('is_pdf', False):
        w = quality_metrics.get('width', 0)
        h = quality_metrics.get('height', 0)
        if w > 0 and h > 0 and min(w, h) < 280:
            integrity_report['low_resolution_flag'] = True
            flags.append('LOW_IMAGE_RESOLUTION')

    # 2. Face detection / match step
    face_match_result = FaceMatchService.compare_faces(
        id_photo_path=state['file_path'] if state['doc_type'] == 'ID_PROOF' else None,
        passport_photo_path=state['file_path'] if state['doc_type'] == 'PASSPORT_PHOTO' else None,
    )

    if state['doc_type'] in ('ID_PROOF', 'PASSPORT_PHOTO') and not face_match_result.get('is_match', True):
        # Allow PDF ID proofs where Haar cascade doesn't run directly on PDF binary
        if not quality_metrics.get('is_pdf', False):
            flags.append('NO_CLEAR_FACE_DETECTED')

    return {
        'nodes_executed': nodes,
        'flags': flags,
        'integrity_results': integrity_report,
        'face_match_results': face_match_result,
    }


# ========================================================
# 6. Authenticity Lookup Node (DigiLocker Simulated)
# ========================================================
def node_authenticity_lookup(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('AUTHENTICITY_LOOKUP')

    extracted = state.get('extracted_data', {})
    auth_result = DigiLockerAuthenticityService.verify_authenticity(
        doc_type=state['doc_type'],
        roll_number=extracted.get('roll_number', ''),
        candidate_name=extracted.get('candidate_name', ''),
        file_hash=state['file_hash'],
        document_number=extracted.get('document_number', ''),
    )

    flags = list(state.get('flags', []))
    if not auth_result.get('verified', True):
        flags.append('DIGILOCKER_RECORD_NOT_FOUND')

    return {
        'nodes_executed': nodes,
        'flags': flags,
        'authenticity_results': auth_result,
    }


# ========================================================
# 7. Multi-Signal Confidence Scoring Node (Dynamic, Never Static 95)
# ========================================================
def node_confidence_scoring(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('CONFIDENCE_SCORING')

    flags = state.get('flags', [])
    doc_type = state['doc_type']
    extracted = state.get('extracted_data', {})
    per_field = state.get('per_field_confidence', {})
    quality_metrics = state.get('quality_metrics', {})
    validation = state.get('validation_results', {})
    integrity = state.get('integrity_results', {})
    face_res = state.get('face_match_results', {})
    auth_res = state.get('authenticity_results', {})

    # Signal 1: Visual & Technical Quality (0 - 20 pts)
    tech_q = float(quality_metrics.get('quality_score', 0.7))
    ai_q = float(extracted.get('visual_quality_score', tech_q))
    combined_quality = (tech_q * 0.45) + (ai_q * 0.55)
    signal_quality = round(combined_quality * 20.0, 2)

    # Signal 2: Extraction Completeness & Field Certainty (0 - 25 pts)
    expected_keys = EXPECTED_FIELDS_BY_TYPE.get(doc_type, [])
    if expected_keys:
        present_count = 0
        for key in expected_keys:
            val = extracted.get(key)
            if key == 'roll_number' and not val:
                val = extracted.get('document_number')
            if val is not None and str(val).strip() != '':
                present_count += 1
        completeness_ratio = present_count / len(expected_keys)
    else:
        # Passport photo relies on visual legibility + face presence
        completeness_ratio = 1.0 if extracted.get('is_document_legible', False) else 0.3

    non_zero_confs = [float(v) for v in per_field.values() if isinstance(v, (int, float)) and float(v) > 0]
    avg_field_conf = (sum(non_zero_confs) / len(non_zero_confs)) if non_zero_confs else 0.45
    signal_extraction = round(((completeness_ratio * 0.55) + (avg_field_conf * 0.45)) * 25.0, 2)

    # Signal 3: Cross-Validation Alignment (0 - 25 pts)
    val_parts = []
    name_ratio = validation.get('name_match_ratio')
    if name_ratio is not None:
        val_parts.append(float(name_ratio))
    marks_score = validation.get('marks_match_score')
    if marks_score is not None:
        val_parts.append(float(marks_score))
    dob_match = validation.get('dob_match')
    if dob_match is not None:
        val_parts.append(1.0 if dob_match else 0.2)
    if not validation.get('arithmetic_ok', True):
        val_parts.append(0.25)

    if val_parts:
        val_ratio = sum(val_parts) / len(val_parts)
    else:
        # Neutral baseline when application profile fields aren't entered yet
        val_ratio = 0.78 if doc_type != 'PASSPORT_PHOTO' else 0.90
    signal_validation = round(val_ratio * 25.0, 2)

    # Signal 4: Integrity & Biometrics (0 - 15 pts)
    integrity_ratio = 1.0
    if integrity.get('duplicate_detected'):
        integrity_ratio = 0.0
    else:
        if integrity.get('tamper_flag'):
            integrity_ratio -= 0.50
        if integrity.get('low_resolution_flag'):
            integrity_ratio -= 0.25
        if doc_type in ('ID_PROOF', 'PASSPORT_PHOTO') and not quality_metrics.get('is_pdf', False):
            face_conf = float(face_res.get('confidence', 0.5))
            integrity_ratio = (integrity_ratio * 0.5) + (face_conf * 0.5)
    signal_integrity = round(max(0.0, integrity_ratio) * 15.0, 2)

    # Signal 5: Authenticity & Document Type Match (0 - 15 pts)
    if 'DOCUMENT_TYPE_MISMATCH' in flags:
        auth_ratio = 0.15
    elif auth_res.get('verified'):
        auth_ratio = 1.0 if doc_type != 'PASSPORT_PHOTO' else 0.92
    else:
        auth_ratio = 0.35
    signal_authenticity = round(auth_ratio * 15.0, 2)

    raw_total = signal_quality + signal_extraction + signal_validation + signal_integrity + signal_authenticity

    # Explicit Flag Penalties for hard anomalies
    penalties = 0.0
    if 'DOCUMENT_ILLEGIBLE_OR_BLURRY' in flags:
        penalties += 35.0
    if 'DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS' in flags:
        penalties += 65.0
    if 'DOCUMENT_TYPE_MISMATCH' in flags:
        penalties += 32.0
    if 'NAME_MISMATCH' in flags:
        penalties += 18.0
    if 'MARKS_MISMATCH_WITH_APPLICATION' in flags:
        penalties += 16.0
    if 'DOB_MISMATCH' in flags:
        penalties += 12.0
    if 'ARITHMETIC_INCONSISTENCY' in flags:
        penalties += 15.0
    if 'NO_CLEAR_FACE_DETECTED' in flags:
        penalties += 18.0

    final_score = round(max(4.0, min(99.5, raw_total - penalties)), 1)

    breakdown = {
        'visual_quality_pts': signal_quality,
        'extraction_completeness_pts': signal_extraction,
        'cross_validation_pts': signal_validation,
        'integrity_biometric_pts': signal_integrity,
        'authenticity_type_pts': signal_authenticity,
        'raw_total': round(raw_total, 1),
        'penalties': round(penalties, 1),
        'final_score': final_score,
    }

    return {
        'nodes_executed': nodes,
        'scoring_breakdown': breakdown,
        'overall_confidence': final_score,
    }


# ========================================================
# 8. Routing Node (High, Medium, Low)
# ========================================================
def node_routing(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('ROUTING')

    score = state.get('overall_confidence', 0.0)
    flags = state.get('flags', [])
    extracted = state.get('extracted_data', {})

    critical_rejection_flags = [
        'DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS',
        'DOCUMENT_ILLEGIBLE_OR_BLURRY',
        'DOCUMENT_TYPE_MISMATCH',
    ]

    has_critical_fail = any(f in flags for f in critical_rejection_flags)
    blocking_review_flags = [
        'NAME_MISMATCH',
        'MARKS_MISMATCH_WITH_APPLICATION',
        'DOB_MISMATCH',
        'ARITHMETIC_INCONSISTENCY',
        'TAMPER_OR_EDIT_SUSPECTED',
        'NO_CLEAR_FACE_DETECTED',
        'DIGILOCKER_RECORD_NOT_FOUND',
    ]
    has_review_flag = any(f in flags for f in blocking_review_flags)

    if score >= 85.0 and not has_critical_fail and not has_review_flag:
        decision = 'HIGH'  # Auto-verified
        detected_name = extracted.get('candidate_name') or 'Applicant'
        doc_label = extracted.get('detected_document_type') or state.get('doc_type', 'DOCUMENT')
        ai_summary = (
            f"Auto-verified ({score}% confidence). Detected document '{doc_label}' "
            f"for {detected_name}. {extracted.get('extraction_notes', '')}"
        ).strip()
        rejection_reason = ""
    elif score < 50.0 or has_critical_fail:
        decision = 'LOW'  # Auto-rejected
        if 'DOCUMENT_TYPE_MISMATCH' in flags:
            rejection_reason = (
                f"Document type mismatch: You selected {state.get('doc_type', 'DOCUMENT')}, but the uploaded file appears to be "
                f"'{extracted.get('detected_document_type', 'a different document')}'. Please upload the correct document."
            )
        elif 'DOCUMENT_ILLEGIBLE_OR_BLURRY' in flags:
            rejection_reason = "The uploaded document is blurry, illegible, or lacks readable text. Please re-upload a clear scan or PDF."
        elif 'DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS' in flags:
            rejection_reason = "Integrity check failed: This identical document hash was previously submitted by another applicant."
        else:
            rejection_reason = f"Verification failed with low confidence ({score}%). Multiple inconsistencies detected."
        ai_summary = f"Auto-rejected ({score}% confidence) due to: {', '.join(flags)}."
    else:
        decision = 'MEDIUM'  # Sent to Officer review queue
        rejection_reason = ""
        flag_str = ', '.join(flags) if flags else 'Moderate extraction certainty'
        ai_summary = f"Flagged for human officer review ({score}% confidence). Signals noted: {flag_str}."

    return {
        'nodes_executed': nodes,
        'routing_decision': decision,
        'ai_summary': ai_summary,
        'rejection_reason': rejection_reason,
    }


def create_verification_graph():
    workflow = StateGraph(VerificationState)

    workflow.add_node("intake", node_intake_and_classification)
    workflow.add_node("preprocessing", node_preprocessing)
    workflow.add_node("extraction", node_text_extraction)
    workflow.add_node("validation", node_validation)
    workflow.add_node("integrity", node_integrity_checks)
    workflow.add_node("authenticity", node_authenticity_lookup)
    workflow.add_node("scoring", node_confidence_scoring)
    workflow.add_node("routing", node_routing)

    workflow.set_entry_point("intake")
    workflow.add_edge("intake", "preprocessing")
    workflow.add_edge("preprocessing", "extraction")
    workflow.add_edge("extraction", "validation")
    workflow.add_edge("validation", "integrity")
    workflow.add_edge("integrity", "authenticity")
    workflow.add_edge("authenticity", "scoring")
    workflow.add_edge("scoring", "routing")
    workflow.add_edge("routing", END)

    return workflow.compile()


def run_document_verification_pipeline(document_id):
    """Executes the full LangGraph pipeline for a DocumentRecord and commits results to DB"""
    doc = DocumentRecord.objects(id=document_id).first()
    if not doc:
        logger.error(f"Document not found: {document_id}")
        return None

    user_app = ApplicationDocument.objects(user_id=doc.user_id).first()
    user_profile = StudentProfileDocument.objects(user_id=doc.user_id).first()

    from database.models import UserDocument
    u = UserDocument.objects(id=doc.user_id).first()
    candidate_name = u.full_name if u else ''

    app_data = {
        'candidate_name': candidate_name,
        'dob': user_profile.dob if user_profile else '',
        'class_10_percentage': user_app.class_10_percentage if user_app else 0.0,
        'class_12_percentage': user_app.class_12_percentage if user_app else 0.0,
        'entrance_score': user_app.entrance_score if user_app else 0.0,
        'submitted_marks': user_app.class_12_percentage if user_app else 0.0,
    }

    initial_state: VerificationState = {
        'document_id': str(doc.id),
        'user_id': str(doc.user_id),
        'application_id': str(doc.application_id),
        'file_path': doc.file_path,
        'file_name': doc.file_name,
        'file_hash': doc.file_hash,
        'doc_type': doc.document_type,
        'application_data': app_data,
        'quality_metrics': {},
        'preprocessed_path': None,
        'extracted_data': {},
        'per_field_confidence': {},
        'validation_results': {},
        'integrity_results': {},
        'authenticity_results': {},
        'face_match_results': {},
        'scoring_breakdown': {},
        'overall_confidence': 0.0,
        'flags': [],
        'routing_decision': 'MEDIUM',
        'ai_summary': '',
        'rejection_reason': '',
        'nodes_executed': [],
    }

    graph = create_verification_graph()
    final_output = graph.invoke(initial_state)

    route = final_output.get('routing_decision')
    if route == 'HIGH':
        doc.status = 'VERIFIED'
    elif route == 'LOW':
        doc.status = 'REJECTED'
    else:
        doc.status = 'REVIEW'

    extracted_payload = dict(final_output.get('extracted_data', {}))
    extracted_payload['_scoring_breakdown'] = final_output.get('scoring_breakdown', {})
    extracted_payload['_validation'] = final_output.get('validation_results', {})

    doc.overall_confidence = final_output.get('overall_confidence', 0.0)
    doc.extracted_fields = extracted_payload
    doc.per_field_confidence = final_output.get('per_field_confidence', {})
    doc.flags = final_output.get('flags', [])
    doc.ai_summary = final_output.get('ai_summary', '')
    doc.rejection_reason = final_output.get('rejection_reason', '')
    doc.save()

    run_record = VerificationRunRecord(
        document_id=str(doc.id),
        user_id=str(doc.user_id),
        graph_nodes_executed=final_output.get('nodes_executed', []),
        steps_summary={
            'validation': final_output.get('validation_results', {}),
            'scoring': final_output.get('scoring_breakdown', {}),
            'quality': final_output.get('quality_metrics', {}),
        },
        integrity_report=final_output.get('integrity_results', {}),
        authenticity_result=final_output.get('authenticity_results', {}),
        face_match_result=final_output.get('face_match_results', {}),
        final_score=final_output.get('overall_confidence', 0.0),
        route='AUTO_VERIFIED' if route == 'HIGH' else ('AUTO_REJECTED' if route == 'LOW' else 'OFFICER_QUEUE'),
        decided_by='LANGGRAPH_PIPELINE',
    )
    run_record.save()

    AuditLogRecord(
        actor_id='LANGGRAPH_AI',
        actor_role='SYSTEM',
        actor_name='LangGraph 8-Node Verification Pipeline',
        action='DOCUMENT_VERIFIED' if doc.status == 'VERIFIED' else ('DOCUMENT_REJECTED' if doc.status == 'REJECTED' else 'DOCUMENT_FLAGGED_REVIEW'),
        target_type='DOCUMENT',
        target_id=str(doc.id),
        details={
            'document_type': doc.document_type,
            'confidence': doc.overall_confidence,
            'scoring_breakdown': final_output.get('scoring_breakdown', {}),
            'status': doc.status,
            'flags': doc.flags,
        }
    ).save()

    NotificationRecord(
        user_id=str(doc.user_id),
        title=f"Document Update: {doc.document_type}",
        message=f"Status: {doc.status}. Confidence: {doc.overall_confidence}%. {doc.ai_summary or doc.rejection_reason}",
        type='SUCCESS' if doc.status == 'VERIFIED' else ('ERROR' if doc.status == 'REJECTED' else 'WARNING'),
    ).save()

    return doc
