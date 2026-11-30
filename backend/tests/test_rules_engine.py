import pytest
import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from database.connection import init_mongo_connection
init_mongo_connection()

from apps.scholarships.engine import calculate_scholarship_for_inputs, get_active_rule

def test_entrance_slab_calculation():
    """Test that LPUNEST score yields exact deterministic slab waiver"""
    rule = get_active_rule()

    # Score 95 -> Top slab 50%
    res_top = calculate_scholarship_for_inputs(entrance_score=95.0, class_12_percentage=75.0, family_income=800000.0, rule=rule)
    assert res_top['final_percentage'] == 50.0

    # Score 85 -> Slab 2 40%
    res_slab2 = calculate_scholarship_for_inputs(entrance_score=85.0, class_12_percentage=75.0, family_income=800000.0, rule=rule)
    assert res_slab2['final_percentage'] == 40.0

    # Score 75 -> Slab 3 30%
    res_slab3 = calculate_scholarship_for_inputs(entrance_score=75.0, class_12_percentage=75.0, family_income=800000.0, rule=rule)
    assert res_slab3['final_percentage'] == 30.0

def test_multi_factor_stacking_and_capping():
    """Test stacking multiple bonuses and strictly enforcing the 60% cap"""
    rule = get_active_rule()

    # Top entrance (50%) + 12th board honors (10%) + State sports (10%) + Income bonus (10%) = 80% total -> CAPPED to 60%
    res_stacked = calculate_scholarship_for_inputs(
        entrance_score=95.0,
        class_12_percentage=92.0,
        family_income=200000.0,
        sports_tier='STATE',
        rule=rule
    )

    assert res_stacked['uncapped_total'] == 80.0
    assert res_stacked['final_percentage'] == 60.0
    assert res_stacked['was_capped'] is True
    assert len(res_stacked['calculated_breakdown']) == 4

def test_itemized_breakdown_auditability():
    """Test that every contributing rule is itemized with exact percentage and rule source"""
    rule = get_active_rule()
    res = calculate_scholarship_for_inputs(
        entrance_score=82.0, # 40%
        class_12_percentage=96.0, # 15%
        family_income=900000.0, # 0%
        sports_tier='NONE',
        rule=rule
    )

    assert res['final_percentage'] == 55.0
    assert res['was_capped'] is False
    factors = [item['factor'] for item in res['calculated_breakdown']]
    assert 'Entrance Score (LPUNEST/JEE)' in factors
    assert 'Class 12th Board Merit' in factors
