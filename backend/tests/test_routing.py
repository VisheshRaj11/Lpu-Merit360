import pytest
import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from ai.graph import node_routing, node_confidence_scoring

def test_high_confidence_auto_verify():
    """Documents with >= 85% confidence and zero flags route to HIGH (Auto-Verified)"""
    state = {
        'overall_confidence': 96.0,
        'flags': [],
        'nodes_executed': [],
    }
    res = node_routing(state)
    assert res['routing_decision'] == 'HIGH'
    assert res['rejection_reason'] == ''

def test_medium_confidence_officer_queue():
    """Documents with discrepancies (e.g. NAME_MISMATCH) route to MEDIUM for human review"""
    state = {
        'overall_confidence': 65.0,
        'flags': ['NAME_MISMATCH'],
        'nodes_executed': [],
    }
    res = node_routing(state)
    assert res['routing_decision'] == 'MEDIUM'
    assert 'Flagged for human officer review' in res['ai_summary']

def test_low_confidence_auto_rejection():
    """Documents with blur, corruption, or duplicate violations route to LOW (Auto-Rejected)"""
    state = {
        'overall_confidence': 30.0,
        'flags': ['DOCUMENT_ILLEGIBLE_OR_BLURRY'],
        'nodes_executed': [],
    }
    res = node_routing(state)
    assert res['routing_decision'] == 'LOW'
    assert 'blurry' in res['rejection_reason'].lower()

def test_duplicate_file_rejection():
    state = {
        'overall_confidence': 20.0,
        'flags': ['DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS'],
        'nodes_executed': [],
    }
    res = node_routing(state)
    assert res['routing_decision'] == 'LOW'
    assert 'identical document hash' in res['rejection_reason'].lower()


def test_multi_signal_confidence_varies_across_documents():
    """Verify multi-agent scoring produces distinct scores from actual document signals, not static 95."""
    high_quality_state = {
        'doc_type': '12TH_MARKSHEET',
        'flags': [],
        'nodes_executed': [],
        'quality_metrics': {'quality_score': 0.96},
        'extracted_data': {
            'candidate_name': 'Aarav Sharma',
            'roll_number': 'CBSE-2026-1234',
            'board_or_authority': 'CBSE',
            'calculated_percentage': 91.5,
            'passing_year': 2026,
            'visual_quality_score': 0.95,
            'is_document_legible': True,
        },
        'per_field_confidence': {'candidate_name': 0.97, 'document_number': 0.95, 'authority': 0.96, 'primary_metric': 0.94},
        'validation_results': {'name_match_ratio': 1.0, 'marks_match_score': 1.0, 'dob_match': True, 'arithmetic_ok': True},
        'integrity_results': {'duplicate_detected': False, 'tamper_flag': False, 'low_resolution_flag': False},
        'face_match_results': {'confidence': 0.9},
        'authenticity_results': {'verified': True},
    }
    moderate_quality_state = {
        'doc_type': '12TH_MARKSHEET',
        'flags': [],
        'nodes_executed': [],
        'quality_metrics': {'quality_score': 0.68},
        'extracted_data': {
            'candidate_name': 'Aarav Sharma',
            'roll_number': 'CBSE-2026-1234',
            'board_or_authority': None,
            'calculated_percentage': 91.5,
            'passing_year': None,
            'visual_quality_score': 0.65,
            'is_document_legible': True,
        },
        'per_field_confidence': {'candidate_name': 0.78, 'document_number': 0.72, 'authority': 0.0, 'primary_metric': 0.76},
        'validation_results': {'name_match_ratio': 0.88, 'marks_match_score': 0.96, 'dob_match': None, 'arithmetic_ok': True},
        'integrity_results': {'duplicate_detected': False, 'tamper_flag': False, 'low_resolution_flag': False},
        'face_match_results': {'confidence': 0.9},
        'authenticity_results': {'verified': True},
    }

    res_high = node_confidence_scoring(high_quality_state)
    res_mod = node_confidence_scoring(moderate_quality_state)
    assert res_high['overall_confidence'] > res_mod['overall_confidence']
    assert res_high['overall_confidence'] != 95.0
    assert 60.0 <= res_mod['overall_confidence'] < 85.0


def test_aadhaar_masking_and_type_mismatch_routing():
    from ai.services.gemini_service import mask_aadhaar_numbers
    assert mask_aadhaar_numbers('1234 5678 9012') == 'XXXX-XXXX-9012'
    res = node_routing({
        'doc_type': '12TH_MARKSHEET',
        'overall_confidence': 35.0,
        'flags': ['DOCUMENT_TYPE_MISMATCH'],
        'extracted_data': {'detected_document_type': 'ID_PROOF'},
        'nodes_executed': [],
    })
    assert res['routing_decision'] == 'LOW'
    assert 'mismatch' in res['rejection_reason'].lower()
