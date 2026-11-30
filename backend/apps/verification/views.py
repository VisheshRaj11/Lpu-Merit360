import datetime
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from apps.authentication.permissions import IsOfficer
from database.models import (
    DocumentRecord,
    UserDocument,
    ApplicationDocument,
    StudentProfileDocument,
    AuditLogRecord,
    NotificationRecord
)
from apps.scholarships.engine import calculate_scholarship

class OfficerQueueView(APIView):
    permission_classes = [IsAuthenticated, IsOfficer]

    def get(self, request):
        status_filter = request.query_params.get('status', 'REVIEW')
        doc_type_filter = request.query_params.get('doc_type')

        query = {}
        if status_filter and status_filter.upper() != 'ALL':
            query['status'] = status_filter.upper()
        if doc_type_filter:
            query['document_type'] = doc_type_filter.upper()

        docs = DocumentRecord.objects(**query).order_by('-created_at')

        results = []
        for d in docs:
            doc_dict = d.to_dict()
            user = UserDocument.objects(id=d.user_id).first()
            app = ApplicationDocument.objects(user_id=d.user_id).first()
            doc_dict['applicant_name'] = user.full_name if user else 'Unknown Applicant'
            doc_dict['applicant_email'] = user.email if user else ''
            doc_dict['application_number'] = app.application_number if app else ''
            results.append(doc_dict)

        return Response(results)

class OfficerReviewActionView(APIView):
    permission_classes = [IsAuthenticated, IsOfficer]

    def post(self, request, doc_id):
        doc = DocumentRecord.objects(id=doc_id).first()
        if not doc:
            return Response({'detail': 'Document not found.'}, status=status.HTTP_404_NOT_FOUND)

        action = request.data.get('action', '').strip().upper()
        remarks = request.data.get('remarks', '').strip()

        if action not in ['APPROVE', 'REJECT']:
            return Response({'detail': 'Action must be APPROVE or REJECT.'}, status=status.HTTP_400_BAD_REQUEST)

        if not remarks:
            return Response({'detail': 'Officer remarks are mandatory.'}, status=status.HTTP_400_BAD_REQUEST)

        old_status = doc.status
        now = datetime.datetime.utcnow()

        if action == 'APPROVE':
            doc.status = 'VERIFIED'
            doc.rejection_reason = ''
        else:
            doc.status = 'REJECTED'
            doc.rejection_reason = remarks

        doc.reviewer_id = request.user.id
        doc.reviewer_name = request.user.full_name
        doc.reviewer_remarks = remarks
        doc.reviewed_at = now
        doc.save()

        # Audit log
        AuditLogRecord(
            actor_id=request.user.id,
            actor_role=request.user.role,
            actor_name=request.user.full_name,
            action=f"OFFICER_MANUAL_{action}",
            target_type='DOCUMENT',
            target_id=str(doc.id),
            details={
                'old_status': old_status,
                'new_status': doc.status,
                'remarks': remarks,
                'document_type': doc.document_type
            }
        ).save()

        # In-app student notification
        NotificationRecord(
            user_id=doc.user_id,
            title=f"Officer Decision: {doc.document_type}",
            message=f"Your document was {doc.status} by Verification Officer {request.user.full_name}. Remarks: {remarks}",
            type='SUCCESS' if doc.status == 'VERIFIED' else 'ERROR',
        ).save()

        # Check if scholarship should be recomputed
        try:
            calculate_scholarship(doc.user_id, doc.application_id)
        except Exception:
            pass

        return Response({
            'message': f"Document successfully marked as {doc.status}",
            'document': doc.to_dict(),
        })
