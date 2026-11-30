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
