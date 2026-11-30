import os
import hashlib
from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from apps.authentication.permissions import IsStudent
from database.models import DocumentRecord, ApplicationDocument, AuditLogRecord
from .tasks import verify_document_task

class DocumentUploadView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        uploaded_file = request.FILES.get('file')
        document_type = request.data.get('document_type', '').strip().upper()

        if not uploaded_file:
            return Response({'detail': 'No file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)

        valid_types = [
            '10TH_MARKSHEET',
            '12TH_MARKSHEET',
            'ENTRANCE_SCORECARD',
            'ID_PROOF',
            'PASSPORT_PHOTO',
            'CATEGORY_CERTIFICATE',
            'INCOME_CERTIFICATE'
        ]
        if document_type not in valid_types:
            return Response({'detail': f"Invalid document type. Allowed: {', '.join(valid_types)}"}, status=status.HTTP_400_BAD_REQUEST)

        # File size check (Max 15MB)
        if uploaded_file.size > 15 * 1024 * 1024:
            return Response({'detail': 'File size exceeds maximum permitted limit (15MB).'}, status=status.HTTP_400_BAD_REQUEST)

        # Compute SHA-256 hash
        hasher = hashlib.sha256()
        for chunk in uploaded_file.chunks():
            hasher.update(chunk)
        file_hash = hasher.hexdigest()

        # Save to local storage
        user_folder = os.path.join(settings.MEDIA_ROOT, 'documents', str(request.user.id))
        os.makedirs(user_folder, exist_ok=True)
        clean_filename = f"{document_type}_{file_hash[:10]}_{uploaded_file.name}"
        saved_path = os.path.join(user_folder, clean_filename)

        with open(saved_path, 'wb+') as destination:
            for chunk in uploaded_file.chunks():
                destination.write(chunk)

        # Retrieve application ID
        app = ApplicationDocument.objects(user_id=request.user.id).first()
        app_id = str(app.id) if app else 'default'

        # Check if existing document of this type exists for this user (re-upload flow)
        existing = DocumentRecord.objects(user_id=request.user.id, document_type=document_type).first()
        if existing:
            doc = existing
            doc.file_name = uploaded_file.name
            doc.file_path = saved_path
            doc.file_hash = file_hash
            doc.file_size_bytes = uploaded_file.size
            doc.mime_type = uploaded_file.content_type or 'image/jpeg'
            doc.status = 'PROCESSING'
            doc.rejection_reason = ''
            doc.ai_summary = 'Initiating automated LangGraph verification...'
            doc.flags = []
            doc.save()
        else:
            doc = DocumentRecord(
                user_id=request.user.id,
                application_id=app_id,
                document_type=document_type,
                file_name=uploaded_file.name,
                file_path=saved_path,
                file_hash=file_hash,
                file_size_bytes=uploaded_file.size,
                mime_type=uploaded_file.content_type or 'image/jpeg',
                status='PROCESSING',
                ai_summary='Initiating automated LangGraph verification...',
            )
            doc.save()

        # Log audit entry
        AuditLogRecord(
            actor_id=request.user.id,
            actor_role='STUDENT',
            actor_name=request.user.full_name,
            action='DOCUMENT_UPLOAD',
            target_type='DOCUMENT',
            target_id=str(doc.id),
            details={'document_type': document_type, 'file_hash': file_hash, 'file_name': uploaded_file.name},
        ).save()

        # Dispatch async Celery / eager pipeline
        try:
            verify_document_task.delay(str(doc.id))
        except Exception as e:
            # Direct synchronous execution if Celery broker dispatch fails
            from ai.graph import run_document_verification_pipeline
            run_document_verification_pipeline(str(doc.id))

        # Re-fetch document for latest state
        doc.reload()
        return Response(doc.to_dict(), status=status.HTTP_201_CREATED)

class MyDocumentsView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        docs = DocumentRecord.objects(user_id=request.user.id).order_by('-created_at')
        return Response([d.to_dict() for d in docs])

class DocumentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, doc_id):
        doc = DocumentRecord.objects(id=doc_id).first()
        if not doc:
            return Response({'detail': 'Document not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Privacy check: students can only access their own documents
        if request.user.role == 'STUDENT' and doc.user_id != request.user.id:
            return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

        from database.models import UserDocument, ApplicationDocument, StudentProfileDocument
        data = doc.to_dict()
        user = UserDocument.objects(id=doc.user_id).first()
        app = ApplicationDocument.objects(user_id=doc.user_id).first()
        profile = StudentProfileDocument.objects(user_id=doc.user_id).first()

        data['applicant_name'] = user.full_name if user else 'Applicant'
        data['applicant_email'] = user.email if user else ''
        data['applicant_dob'] = profile.dob if profile and profile.dob else 'Not provided'
        data['applicant_marks'] = f"{app.class_12_percentage}%" if app and app.class_12_percentage else 'Pending Entry'
        return Response(data)

class DocumentStatusPollingView(APIView):
    """Ultra-fast lightweight polling endpoint for real-time status updates"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role == 'STUDENT':
            docs = DocumentRecord.objects(user_id=request.user.id).only('id', 'document_type', 'status', 'overall_confidence')
        else:
            docs = DocumentRecord.objects().only('id', 'document_type', 'status', 'overall_confidence')

        return Response([
            {
                'id': str(d.id),
                'document_type': d.document_type,
                'status': d.status,
                'overall_confidence': d.overall_confidence
            }
            for d in docs
        ])
