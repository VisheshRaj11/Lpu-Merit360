from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from apps.authentication.permissions import IsStudent
from database.models import ApplicationDocument, StudentProfileDocument, DocumentRecord, AuditLogRecord
from apps.scholarships.engine import calculate_scholarship

class MyApplicationView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        app = ApplicationDocument.objects(user_id=request.user.id).first()
        if not app:
            app_num = f"LPU-2026-{str(request.user.id)[-4:].upper()}"
            app = ApplicationDocument(
                user_id=request.user.id,
                application_number=app_num,
                program='B.Tech Computer Science and Engineering',
                entrance_exam_name='LPUNEST',
                entrance_score=85.0,
                entrance_rank=1250,
                class_10_percentage=89.0,
                class_12_percentage=91.5,
                sports_tier='NONE',
                defense_category=False,
                orphan_or_single_girl=False,
                status='SUBMITTED',
            )
            app.save()

        return Response(app.to_dict())

    def put(self, request):
        app = ApplicationDocument.objects(user_id=request.user.id).first()
        if not app:
            return Response({'detail': 'Application not found.'}, status=status.HTTP_404_NOT_FOUND)

        data = request.data
        if 'program' in data: app.program = str(data['program'])
        if 'entrance_exam_name' in data: app.entrance_exam_name = str(data['entrance_exam_name'])
        if 'entrance_score' in data: app.entrance_score = float(data['entrance_score'])
        if 'entrance_rank' in data: app.entrance_rank = int(data['entrance_rank'])
        if 'class_10_percentage' in data: app.class_10_percentage = float(data['class_10_percentage'])
        if 'class_12_percentage' in data: app.class_12_percentage = float(data['class_12_percentage'])
        if 'sports_tier' in data: app.sports_tier = str(data['sports_tier'])
        if 'defense_category' in data: app.defense_category = bool(data['defense_category'])
        if 'orphan_or_single_girl' in data: app.orphan_or_single_girl = bool(data['orphan_or_single_girl'])

        app.save()

        # Recalculate scholarship deterministically
        try:
            calculate_scholarship(request.user.id, str(app.id))
        except Exception as e:
            pass

        AuditLogRecord(
            actor_id=request.user.id,
            actor_role='STUDENT',
            actor_name=request.user.full_name,
            action='APPLICATION_UPDATE',
            target_type='APPLICATION',
            target_id=str(app.id),
            details={'updated_fields': list(data.keys())},
        ).save()

        return Response(app.to_dict())

class MyProfileView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        profile = StudentProfileDocument.objects(user_id=request.user.id).first()
        if not profile:
            profile = StudentProfileDocument(user_id=request.user.id).save()
        return Response(profile.to_dict())

    def put(self, request):
        profile = StudentProfileDocument.objects(user_id=request.user.id).first()
        if not profile:
            profile = StudentProfileDocument(user_id=request.user.id)

        data = request.data
        if 'dob' in data: profile.dob = str(data['dob'])
        if 'gender' in data: profile.gender = str(data['gender'])
        if 'category' in data: profile.category = str(data['category'])
        if 'family_income' in data: profile.family_income = float(data['family_income'])
        if 'state' in data: profile.state = str(data['state'])
        if 'city' in data: profile.city = str(data['city'])
        if 'consent_given' in data: profile.consent_given = bool(data['consent_given'])

        profile.save()

        # Recalculate scholarship with updated profile parameters
        app = ApplicationDocument.objects(user_id=request.user.id).first()
        if app:
            try:
                calculate_scholarship(request.user.id, str(app.id))
            except Exception:
                pass

        return Response(profile.to_dict())

class ApplicationStatusView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        app = ApplicationDocument.objects(user_id=request.user.id).first()
        docs = DocumentRecord.objects(user_id=request.user.id)

        total_docs = len(docs)
        verified_count = sum(1 for d in docs if d.status == 'VERIFIED')
        review_count = sum(1 for d in docs if d.status == 'REVIEW')
        rejected_count = sum(1 for d in docs if d.status == 'REJECTED')

        return Response({
            'application_number': app.application_number if app else '',
            'status': app.status if app else 'DRAFT',
            'total_docs': total_docs,
            'verified_count': verified_count,
            'review_count': review_count,
            'rejected_count': rejected_count,
            'is_fully_verified': total_docs > 0 and verified_count == total_docs,
        })
