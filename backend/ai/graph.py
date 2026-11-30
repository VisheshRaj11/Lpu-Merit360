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
    NotificationRecord
)
from ai.services.ocr_service import preprocess_image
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
    preprocessed_path: Optional[str]
    extracted_data: Dict[str, Any]
    per_field_confidence: Dict[str, float]
    validation_results: Dict[str, Any]
    integrity_results: Dict[str, Any]
    authenticity_results: Dict[str, Any]
    face_match_results: Dict[str, Any]
    overall_confidence: float
    flags: List[str]
    routing_decision: str # 'HIGH', 'MEDIUM', 'LOW'
    ai_summary: str
    rejection_reason: str
    nodes_executed: List[str]

# ========================================================
# 1. Intake and Classification Node
# ========================================================
def node_intake_and_classification(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('INTAKE_AND_CLASSIFICATION')

    flags = list(state.get('flags', []))
    file_path = state['file_path']
    file_name = os.path.basename(file_path).lower()

    # Validate file existence and extension
    valid_exts = ['.jpg', '.jpeg', '.png', '.pdf']
    _, ext = os.path.splitext(file_name)
    if ext not in valid_exts:
        flags.append('INVALID_FILE_EXTENSION')

    file_size = os.path.getsize(file_path) if os.path.exists(file_path) else 0
    if file_size > 15 * 1024 * 1024:
        flags.append('FILE_SIZE_EXCEEDED')

    return {
        'nodes_executed': nodes,
        'flags': flags,
    }

# ========================================================
# 2. Preprocessing Node
# ========================================================
def node_preprocessing(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('PREPROCESSING')

    file_path = state['file_path']
    # Execute deskew, normalization
    preprocess_image(file_path)

    return {
        'nodes_executed': nodes,
        'preprocessed_path': file_path,
    }

# ========================================================
# 3. Text Extraction Node (Gemini + Local OCR)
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
    flags = list(state.get('flags', []))
    validation_notes = []

    # 1. Candidate Name Fuzzy Match
    extracted_name = (extracted.get('candidate_name') or '').strip().lower()
    expected_name = (app_data.get('candidate_name') or '').strip().lower()

    name_match_ratio = 1.0
    if extracted_name and expected_name:
        name_match_ratio = SequenceMatcher(None, extracted_name, expected_name).ratio()
        if name_match_ratio < 0.75:
            flags.append('NAME_MISMATCH')
            validation_notes.append(f"Name discrepancy: Document says '{extracted.get('candidate_name')}', application registered as '{app_data.get('candidate_name')}'.")

    # 2. Arithmetic verification
    tot_marks = extracted.get('total_marks_obtained')
    max_marks = extracted.get('maximum_marks')
    pct = extracted.get('calculated_percentage')

    if tot_marks and max_marks and max_marks > 0 and pct:
        expected_pct = (tot_marks / max_marks) * 100
        if abs(expected_pct - pct) > 2.0:
            flags.append('ARITHMETIC_INCONSISTENCY')
            validation_notes.append(f"Arithmetic mismatch: {tot_marks}/{max_marks} computes to {expected_pct:.1f}%, but marksheet printed {pct}%.")

    return {
        'nodes_executed': nodes,
        'flags': flags,
        'validation_results': {
            'name_match_ratio': name_match_ratio,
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
    current_doc_id = state['document_id']
    user_id = state['user_id']
    flags = list(state.get('flags', []))
    integrity_report = {'duplicate_detected': False, 'tamper_flag': False}

    # 1. SHA-256 duplicate detection across different applicant records in MongoDB
    try:
        dup = DocumentRecord.objects(file_hash=file_hash, user_id__ne=user_id).first()
        if dup:
            flags.append('DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS')
            integrity_report['duplicate_detected'] = True
            integrity_report['duplicate_owner_app'] = dup.application_id
    except Exception as e:
        logger.warning(f"Duplicate hash check query note: {e}")

    # 2. Face match step (simulated behind clean interface)
    face_match_result = FaceMatchService.compare_faces(
        id_photo_path=state['file_path'] if state['doc_type'] == 'ID_PROOF' else None,
        passport_photo_path=state['file_path'] if state['doc_type'] == 'PASSPORT_PHOTO' else None,
    )

    return {
        'nodes_executed': nodes,
        'flags': flags,
        'integrity_report': integrity_report,
        'face_match_results': face_match_result,
    }

# ========================================================
# 6. Authenticity Lookup Node (DigiLocker Mock)
# ========================================================
def node_authenticity_lookup(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('AUTHENTICITY_LOOKUP')

    extracted = state.get('extracted_data', {})
    auth_result = DigiLockerAuthenticityService.verify_authenticity(
        doc_type=state['doc_type'],
        roll_number=extracted.get('roll_number', ''),
        candidate_name=extracted.get('candidate_name', ''),
        file_hash=state['file_hash']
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
# 7. Confidence Scoring Node
# ========================================================
def node_confidence_scoring(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('CONFIDENCE_SCORING')

    flags = state.get('flags', [])
    extracted = state.get('extracted_data', {})
    per_field = state.get('per_field_confidence', {})

    # Base score
    score = 95.0

    # Penalties based on flags
    if 'DOCUMENT_ILLEGIBLE_OR_BLURRY' in flags:
        score -= 50.0
    if 'NAME_MISMATCH' in flags:
        score -= 30.0
    if 'DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS' in flags:
        score -= 70.0
    if 'ARITHMETIC_INCONSISTENCY' in flags:
        score -= 25.0
    if 'DIGILOCKER_RECORD_NOT_FOUND' in flags:
        score -= 20.0

    # Field-level averages
    if per_field:
        avg_field_conf = sum(per_field.values()) / len(per_field)
        score = (score * 0.7) + (avg_field_conf * 100 * 0.3)

    final_score = max(5.0, min(100.0, score))

    return {
        'nodes_executed': nodes,
        'overall_confidence': round(final_score, 1),
    }

# ========================================================
# 8. Routing Node (High, Medium, Low)
# ========================================================
def node_routing(state: VerificationState) -> Dict[str, Any]:
    nodes = list(state.get('nodes_executed', []))
    nodes.append('ROUTING')

    score = state.get('overall_confidence', 0.0)
    flags = state.get('flags', [])

    critical_rejection_flags = [
        'DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS',
        'DOCUMENT_ILLEGIBLE_OR_BLURRY'
    ]

    has_critical_fail = any(f in flags for f in critical_rejection_flags)

    if score >= 85.0 and len(flags) == 0:
        decision = 'HIGH' # Auto-verified
        ai_summary = "All extraction checks passed with high confidence. Board credentials verified with DigiLocker."
        rejection_reason = ""
    elif score < 50.0 or has_critical_fail:
        decision = 'LOW' # Auto-rejected
        if 'DOCUMENT_ILLEGIBLE_OR_BLURRY' in flags:
            rejection_reason = "The uploaded document is blurry, illegible, or has insufficient resolution. Please re-upload a clear, well-lit scan."
        elif 'DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS' in flags:
            rejection_reason = "Integrity check failed: This identical document hash was previously submitted by another applicant."
        else:
            rejection_reason = f"Verification failed with low confidence ({score}%). Multiple inconsistencies detected."
        ai_summary = f"Auto-rejected due to critical flags: {', '.join(flags)}."
    else:
        decision = 'MEDIUM' # Sent to Officer review queue
        rejection_reason = ""
        ai_summary = f"Flagged for human officer review (Confidence {score}%). Discrepancies noted: {', '.join(flags)}."

    return {
        'nodes_executed': nodes,
        'routing_decision': decision,
        'ai_summary': ai_summary,
        'rejection_reason': rejection_reason,
    }

# Build LangGraph graph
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

# Pipeline runner
def run_document_verification_pipeline(document_id):
    """Executes the full LangGraph pipeline for a DocumentRecord and commits results to DB"""
    doc = DocumentRecord.objects(id=document_id).first()
    if not doc:
        logger.error(f"Document not found: {document_id}")
        return None

    user_app = ApplicationDocument.objects(user_id=doc.user_id).first()
    user_profile = StudentProfileDocument.objects(user_id=doc.user_id).first()
    user_record = doc.user_id

    app_data = {
        'candidate_name': user_app.user_id if user_app else 'Aarav Sharma',
        'dob': user_profile.dob if user_profile else '2005-06-15',
        'submitted_marks': user_app.class_12_percentage if user_app else 91.5,
    }

    # Fetch user's registered name
    from database.models import UserDocument
    u = UserDocument.objects(id=doc.user_id).first()
    if u:
        app_data['candidate_name'] = u.full_name

    initial_state: VerificationState = {
        'document_id': str(doc.id),
        'user_id': str(doc.user_id),
        'application_id': str(doc.application_id),
        'file_path': doc.file_path,
        'file_name': doc.file_name,
        'file_hash': doc.file_hash,
        'doc_type': doc.document_type,
        'application_data': app_data,
        'preprocessed_path': None,
        'extracted_data': {},
        'per_field_confidence': {},
        'validation_results': {},
        'integrity_results': {},
        'authenticity_results': {},
        'face_match_results': {},
        'overall_confidence': 0.0,
        'flags': [],
        'routing_decision': 'MEDIUM',
        'ai_summary': '',
        'rejection_reason': '',
        'nodes_executed': [],
    }

    graph = create_verification_graph()
    final_output = graph.invoke(initial_state)

    # Map routing decision to document status
    route = final_output.get('routing_decision')
    if route == 'HIGH':
        doc.status = 'VERIFIED'
    elif route == 'LOW':
        doc.status = 'REJECTED'
    else:
        doc.status = 'REVIEW'

    doc.overall_confidence = final_output.get('overall_confidence', 0.0)
    doc.extracted_fields = final_output.get('extracted_data', {})
    doc.per_field_confidence = final_output.get('per_field_confidence', {})
    doc.flags = final_output.get('flags', [])
    doc.ai_summary = final_output.get('ai_summary', '')
    doc.rejection_reason = final_output.get('rejection_reason', '')
    doc.save()

    # Record VerificationRun in DB
    run_record = VerificationRunRecord(
        document_id=str(doc.id),
        user_id=str(doc.user_id),
        graph_nodes_executed=final_output.get('nodes_executed', []),
        steps_summary={
            'validation': final_output.get('validation_results', {}),
            'scoring': {'final_score': final_output.get('overall_confidence')},
        },
        integrity_report=final_output.get('integrity_report', {}),
        authenticity_result=final_output.get('authenticity_results', {}),
        face_match_result=final_output.get('face_match_results', {}),
        final_score=final_output.get('overall_confidence', 0.0),
        route='AUTO_VERIFIED' if route == 'HIGH' else ('AUTO_REJECTED' if route == 'LOW' else 'OFFICER_QUEUE'),
        decided_by='LANGGRAPH_PIPELINE',
    )
    run_record.save()

    # Audit log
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
            'status': doc.status,
            'flags': doc.flags,
        }
    ).save()

    # In-app notification for the student
    NotificationRecord(
        user_id=str(doc.user_id),
        title=f"Document Update: {doc.document_type}",
        message=f"Status: {doc.status}. Confidence: {doc.overall_confidence}%. {doc.ai_summary or doc.rejection_reason}",
        type='SUCCESS' if doc.status == 'VERIFIED' else ('ERROR' if doc.status == 'REJECTED' else 'WARNING'),
    ).save()

    return doc
