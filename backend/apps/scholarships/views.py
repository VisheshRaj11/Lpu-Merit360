from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny

from apps.authentication.permissions import IsStudent, IsAdmin
from database.models import (
    ScholarshipResultRecord,
    ScholarshipRuleDocument,
    ExternalSchemeDocument,
    ApplicationDocument,
    StudentProfileDocument,
    DocumentRecord,
    AuditLogRecord
)
from .engine import (
    get_active_rule,
    calculate_scholarship_for_inputs,
    calculate_scholarship
)

class MyScholarshipResultView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        record = ScholarshipResultRecord.objects(user_id=request.user.id).first()
        if not record:
            app = ApplicationDocument.objects(user_id=request.user.id).first()
            app_id = str(app.id) if app else 'default'
            record = calculate_scholarship(request.user.id, app_id)

        # Check missing documents that could unlock more benefits
        docs = DocumentRecord.objects(user_id=request.user.id)
        has_sports_doc = any(d.document_type == 'CATEGORY_CERTIFICATE' and d.status == 'VERIFIED' for d in docs)
        has_income_doc = any(d.document_type == 'INCOME_CERTIFICATE' and d.status == 'VERIFIED' for d in docs)

        nudges = []
        if not has_income_doc:
            nudges.append({
                'title': 'Upload Income Certificate',
                'description': 'Students with verified family income ≤ ₹5 Lakhs qualify for up to +10% financial support bonus.',
                'action_type': 'INCOME_CERTIFICATE'
            })
        if not has_sports_doc:
            nudges.append({
                'title': 'Add Sports/Cultural Certificate',
                'description': 'State or National level certificates add between +10% to +25% additional tuition waiver.',
                'action_type': 'CATEGORY_CERTIFICATE'
            })

        data = record.to_dict()
        data['nudges'] = nudges
        return Response(data)

class ScholarshipSimulatorView(APIView):
    """Real-time simulator endpoint calculating hypothetical scholarship without changing saved records"""
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        entrance_score = float(data.get('entrance_score', 85.0))
        class_12_percentage = float(data.get('class_12_percentage', 90.0))
        family_income = float(data.get('family_income', 600000.0))
        sports_tier = str(data.get('sports_tier', 'NONE'))
        defense_category = bool(data.get('defense_category', False))
        orphan_or_single_girl = bool(data.get('orphan_or_single_girl', False))

        rule = get_active_rule()
        result = calculate_scholarship_for_inputs(
            entrance_score=entrance_score,
            class_12_percentage=class_12_percentage,
            family_income=family_income,
            sports_tier=sports_tier,
            defense_category=defense_category,
            orphan_or_single_girl=orphan_or_single_girl,
            rule=rule
        )
        return Response(result)

class AdminScholarshipRulesView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        rule = get_active_rule()
        all_rules = ScholarshipRuleDocument.objects().order_by('-version')
        return Response({
            'active_rule': rule.to_dict(),
            'all_rules': [r.to_dict() for r in all_rules],
        })

    def put(self, request):
        data = request.data
        current = get_active_rule()

        # Create new version to preserve auditability
        new_version = current.version + 1
        new_rule = ScholarshipRuleDocument(
            version=new_version,
            name=data.get('name', f"LPU Policy v{new_version}"),
            description=data.get('description', current.description),
            is_active=True,
            max_scholarship_cap=float(data.get('max_scholarship_cap', current.max_scholarship_cap)),
            entrance_slabs=data.get('entrance_slabs', current.entrance_slabs),
            academic_12th_slabs=data.get('academic_12th_slabs', current.academic_12th_slabs),
            income_slabs=data.get('income_slabs', current.income_slabs),
            sports_slabs=data.get('sports_slabs', current.sports_slabs),
            special_category_bonuses=data.get('special_category_bonuses', current.special_category_bonuses),
            updated_by=request.user.email,
        )

        # Deactivate old rule
        current.is_active = False
        current.save()
        new_rule.save()

        # Log audit entry
        AuditLogRecord(
            actor_id=request.user.id,
            actor_role='ADMIN',
            actor_name=request.user.full_name,
            action='SCHOLARSHIP_RULE_UPDATE',
            target_type='SCHOLARSHIP_RULE',
            target_id=str(new_rule.id),
            details={'old_version': current.version, 'new_version': new_version},
        ).save()

        return Response({
            'message': f'Successfully updated scholarship policy to version {new_version}',
            'rule': new_rule.to_dict(),
        })

class ExternalSchemesView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        profile = StudentProfileDocument.objects(user_id=request.user.id).first()
        app = ApplicationDocument.objects(user_id=request.user.id).first()

        income = profile.family_income if profile else 600000.0
        category = profile.category if profile else 'GENERAL'
        marks = app.class_12_percentage if app else 85.0

        schemes = ExternalSchemeDocument.objects()
        ranked = []

        for s in schemes:
            eligible = True
            reasons = []

            # Check category
            if s.eligible_categories and 'ALL' not in s.eligible_categories and category not in s.eligible_categories:
                eligible = False
                reasons.append(f"Requires {', '.join(s.eligible_categories)} category")

            # Check income
            if s.max_family_income and income > s.max_family_income:
                eligible = False
                reasons.append(f"Family income exceeds ₹{s.max_family_income:,.0f} limit")

            # Check marks
            if s.min_marks_percentage and marks < s.min_marks_percentage:
                eligible = False
                reasons.append(f"Minimum {s.min_marks_percentage}% marks required in 12th")

            d = s.to_dict()
            d['is_eligible'] = eligible
            d['eligibility_notes'] = reasons if not eligible else ['You meet all eligibility criteria!']
            ranked.append(d)

        # Sort: eligible first, then by potential benefit
        ranked.sort(key=lambda x: (not x['is_eligible']))
        return Response(ranked)

class ScholarshipRoadmapView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        record = ScholarshipResultRecord.objects(user_id=request.user.id).first()
        pct = record.final_percentage if record else 40.0

        # Dynamic retention criteria based on awarded slab
        min_cgpa = 7.5 if pct <= 30 else 8.0 if pct <= 45 else 8.5
        semesters = []
        for sem in range(1, 9):
            semesters.append({
                'semester': f"Semester {sem}",
                'waiver_percentage': pct,
                'min_cgpa_required': min_cgpa,
                'attendance_requirement': '75%',
                'conditions': 'No disciplinary action or uncleared backlogs',
                'status': 'ACTIVE' if sem <= 2 else 'PROJECTED',
            })

        return Response({
            'current_waiver': pct,
            'retention_cgpa': min_cgpa,
            'semesters': semesters,
            'policy_clause': 'Clause 4.1: Renewal is subject to maintaining CGPA without backlogs in the preceding academic year.'
        })
