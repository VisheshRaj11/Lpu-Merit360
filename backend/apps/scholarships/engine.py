import logging
from database.models import (
    ScholarshipRuleDocument,
    ScholarshipResultRecord,
    ApplicationDocument,
    StudentProfileDocument
)

logger = logging.getLogger(__name__)

DEFAULT_RULE_POLICY = {
    'version': 1,
    'name': 'LPU Standard Multi-Factor Scholarship Policy 2026',
    'description': 'Assumed sample policy, replace with official LPU rules.',
    'max_scholarship_cap': 60.0,
    'entrance_slabs': [
        {'min_score': 90.0, 'max_score': 100.0, 'waiver': 50.0, 'label': 'Slab 1 (Top 10% Percentile)'},
        {'min_score': 80.0, 'max_score': 89.99, 'waiver': 40.0, 'label': 'Slab 2 (High Merit)'},
        {'min_score': 70.0, 'max_score': 79.99, 'waiver': 30.0, 'label': 'Slab 3 (Merit)'},
        {'min_score': 60.0, 'max_score': 69.99, 'waiver': 20.0, 'label': 'Slab 4 (Eligible)'},
    ],
    'academic_12th_slabs': [
        {'min_percentage': 95.0, 'waiver_bonus': 15.0, 'label': 'Board Distinction (95%+)'},
        {'min_percentage': 90.0, 'waiver_bonus': 10.0, 'label': 'Board Honors (90% - 94.9%)'},
        {'min_percentage': 80.0, 'waiver_bonus': 5.0, 'label': 'Board First Class (80% - 89.9%)'},
    ],
    'income_slabs': [
        {'max_income': 250000.0, 'waiver_bonus': 10.0, 'label': 'EWS / Low Income Assistance (≤ ₹2.5 Lakhs)'},
        {'max_income': 500000.0, 'waiver_bonus': 5.0, 'label': 'Middle Income Grant (≤ ₹5.0 Lakhs)'},
    ],
    'sports_slabs': [
        {'tier': 'INTERNATIONAL', 'waiver_bonus': 25.0, 'label': 'International Sports / Cultural Medalist'},
        {'tier': 'NATIONAL', 'waiver_bonus': 15.0, 'label': 'National Sports / Cultural Participant/Medalist'},
        {'tier': 'STATE', 'waiver_bonus': 10.0, 'label': 'State Level Representation'},
        {'tier': 'DISTRICT', 'waiver_bonus': 5.0, 'label': 'District Level Winner'},
    ],
    'special_category_bonuses': {
        'defense_category': {'bonus': 5.0, 'label': 'Wards of Defense / Paramilitary Personnel'},
        'orphan_or_single_girl': {'bonus': 5.0, 'label': 'Single Girl Child / Orphan Empowerment'},
    }
}

def get_active_rule():
    rule = ScholarshipRuleDocument.objects(is_active=True).order_by('-version').first()
    if not rule:
        # Create default rule in DB
        rule = ScholarshipRuleDocument(
            version=1,
            name=DEFAULT_RULE_POLICY['name'],
            description=DEFAULT_RULE_POLICY['description'],
            is_active=True,
            max_scholarship_cap=DEFAULT_RULE_POLICY['max_scholarship_cap'],
            entrance_slabs=DEFAULT_RULE_POLICY['entrance_slabs'],
            academic_12th_slabs=DEFAULT_RULE_POLICY['academic_12th_slabs'],
            income_slabs=DEFAULT_RULE_POLICY['income_slabs'],
            sports_slabs=DEFAULT_RULE_POLICY['sports_slabs'],
            special_category_bonuses=DEFAULT_RULE_POLICY['special_category_bonuses'],
        )
        try:
            rule.save()
        except Exception as e:
            logger.warning(f"Failed to save default rule: {e}")
    return rule

def calculate_scholarship_for_inputs(
    entrance_score=85.0,
    class_12_percentage=91.0,
    family_income=600000.0,
    sports_tier='NONE',
    defense_category=False,
    orphan_or_single_girl=False,
    rule=None
):
    """Pure, deterministic rules calculation engine. No LLM involved in calculating percentages."""
    if not rule:
        rule = get_active_rule()

    breakdown = []
    uncapped_total = 0.0

    # 1. Entrance score slab
    entrance_waiver = 0.0
    entrance_label = 'Below minimum entrance slab'
    for slab in rule.entrance_slabs:
        if float(slab['min_score']) <= entrance_score <= float(slab['max_score']):
            entrance_waiver = float(slab['waiver'])
            entrance_label = slab.get('label', f"{slab['min_score']}-{slab['max_score']}")
            break

    if entrance_waiver > 0:
        breakdown.append({
            'factor': 'Entrance Score (LPUNEST/JEE)',
            'input_value': f"{entrance_score} marks",
            'contribution': entrance_waiver,
            'description': entrance_label,
        })
        uncapped_total += entrance_waiver

    # 2. 12th Board Merit bonus
    board_bonus = 0.0
    board_label = 'Below merit bonus threshold'
    for slab in sorted(rule.academic_12th_slabs, key=lambda x: x['min_percentage'], reverse=True):
        if class_12_percentage >= float(slab['min_percentage']):
            board_bonus = float(slab['waiver_bonus'])
            board_label = slab.get('label', f"{slab['min_percentage']}%+")
            break

    if board_bonus > 0:
        breakdown.append({
            'factor': 'Class 12th Board Merit',
            'input_value': f"{class_12_percentage}%",
            'contribution': board_bonus,
            'description': board_label,
        })
        uncapped_total += board_bonus

    # 3. Family Income Slab
    income_bonus = 0.0
    income_label = 'Above financial assistance limit'
    for slab in sorted(rule.income_slabs, key=lambda x: x['max_income']):
        if family_income <= float(slab['max_income']):
            income_bonus = float(slab['waiver_bonus'])
            income_label = slab.get('label', f"≤ ₹{slab['max_income']}")
            break

    if income_bonus > 0:
        breakdown.append({
            'factor': 'Financial Need & Income Slab',
            'input_value': f"₹{family_income:,.0f} / annum",
            'contribution': income_bonus,
            'description': income_label,
        })
        uncapped_total += income_bonus

    # 4. Sports / Cultural Tier
    sports_bonus = 0.0
    if sports_tier and sports_tier.upper() != 'NONE':
        for slab in rule.sports_slabs:
            if slab['tier'].upper() == sports_tier.upper():
                sports_bonus = float(slab['waiver_bonus'])
                breakdown.append({
                    'factor': 'Sports & Cultural Excellence',
                    'input_value': sports_tier.upper(),
                    'contribution': sports_bonus,
                    'description': slab.get('label', sports_tier),
                })
                uncapped_total += sports_bonus
                break

    # 5. Special Category Bonuses
    bonuses_config = rule.special_category_bonuses or {}
    if defense_category and 'defense_category' in bonuses_config:
        cfg = bonuses_config['defense_category']
        bonus = float(cfg.get('bonus', 5.0))
        breakdown.append({
            'factor': 'Defense Personnel Ward',
            'input_value': 'Verified',
            'contribution': bonus,
            'description': cfg.get('label', 'Defense Quota'),
        })
        uncapped_total += bonus

    if orphan_or_single_girl and 'orphan_or_single_girl' in bonuses_config:
        cfg = bonuses_config['orphan_or_single_girl']
        bonus = float(cfg.get('bonus', 5.0))
        breakdown.append({
            'factor': 'Single Girl Child / Orphan',
            'input_value': 'Eligible',
            'contribution': bonus,
            'description': cfg.get('label', 'Empowerment Quota'),
        })
        uncapped_total += bonus

    # Apply ceiling cap
    cap = float(rule.max_scholarship_cap)
    final_percentage = min(cap, uncapped_total)
    was_capped = uncapped_total > cap

    # Construct plain-language audit explanation
    explanation_parts = [
        f"Under {rule.name} (v{rule.version}), your total scholarship is calculated at {final_percentage:.0f}% tuition waiver."
    ]
    if was_capped:
        explanation_parts.append(f"Your cumulative multi-factor score totaled {uncapped_total:.0f}%, which has been normalized to the maximum institutional ceiling of {cap:.0f}%.")
    else:
        factors_str = ", ".join([f"{item['factor']} (+{item['contribution']:.0f}%)" for item in breakdown])
        if factors_str:
            explanation_parts.append(f"Contributing factors: {factors_str}.")

    explanation_text = " ".join(explanation_parts)

    return {
        'final_percentage': final_percentage,
        'uncapped_total': uncapped_total,
        'cap': cap,
        'was_capped': was_capped,
        'calculated_breakdown': breakdown,
        'explanation_text': explanation_text,
        'rules_version': rule.version,
    }

def calculate_scholarship(user_id, application_id):
    """Calculates and persists scholarship for a specific applicant"""
    app = ApplicationDocument.objects(id=application_id).first()
    if not app:
        app = ApplicationDocument.objects(user_id=user_id).first()
    profile = StudentProfileDocument.objects(user_id=user_id).first()

    entrance_score = app.entrance_score if app else 85.0
    class_12 = app.class_12_percentage if app else 91.0
    income = profile.family_income if profile else 600000.0
    sports = app.sports_tier if app else 'NONE'
    defense = app.defense_category if app else False
    orphan = app.orphan_or_single_girl if app else False

    rule = get_active_rule()
    res = calculate_scholarship_for_inputs(
        entrance_score=entrance_score,
        class_12_percentage=class_12,
        family_income=income,
        sports_tier=sports,
        defense_category=defense,
        orphan_or_single_girl=orphan,
        rule=rule,
    )

    # Persist or update record
    record = ScholarshipResultRecord.objects(user_id=user_id).first()
    if not record:
        record = ScholarshipResultRecord(user_id=user_id, application_id=str(application_id))

    record.rules_version = res['rules_version']
    record.final_percentage = res['final_percentage']
    record.calculated_breakdown = res['calculated_breakdown']
    record.explanation_text = res['explanation_text']
    record.inputs_snapshot = {
        'entrance_score': entrance_score,
        'class_12_percentage': class_12,
        'family_income': income,
        'sports_tier': sports,
        'defense_category': defense,
        'orphan_or_single_girl': orphan,
    }
    record.save()
    return record
