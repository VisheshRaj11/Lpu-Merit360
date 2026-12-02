from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from apps.authentication.permissions import IsAdmin
from database.models import (
    PolicyDocumentRecord,
    ChatSessionDocument,
    AuditLogRecord,
)
from ai.chatbot_graph import (
    generate_policy_answer,
    chunk_policy_text,
    ensure_default_policies_and_schemes,
)


class PolicyDocumentManagerView(APIView):
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdmin()]

    def get(self, request):
        ensure_default_policies_and_schemes()
        docs = PolicyDocumentRecord.objects().order_by('-uploaded_at')
        return Response([d.to_dict() for d in docs])

    def post(self, request):
        title = request.data.get('title', '').strip()
        category = request.data.get('category', 'SCHOLARSHIP').strip().upper()
        content_raw = request.data.get('content', '').strip()
        uploaded_file = request.FILES.get('file')

        if uploaded_file:
            filename_lower = uploaded_file.name.lower()
            if not title:
                title = uploaded_file.name.rsplit('.', 1)[0]
            if filename_lower.endswith('.pdf'):
                try:
                    import pypdf
                    reader = pypdf.PdfReader(uploaded_file)
                    content_raw = "\n\n".join((p.extract_text() or '').strip() for p in reader.pages if (p.extract_text() or '').strip())
                except Exception as e:
                    return Response({'detail': f'Could not read PDF policy file: {e}'}, status=status.HTTP_400_BAD_REQUEST)
            else:
                content_raw = uploaded_file.read().decode('utf-8', errors='ignore').strip()

        if not title or not content_raw:
            return Response({'detail': 'Title and policy content (or uploaded .txt/.md/.pdf file) are required.'}, status=status.HTTP_400_BAD_REQUEST)

        chunks = chunk_policy_text(content_raw)
        if not chunks:
            return Response({'detail': 'Policy content is too short to index into semantic chunks.'}, status=status.HTTP_400_BAD_REQUEST)

        doc = PolicyDocumentRecord(
            title=title,
            category=category if category in ['SCHOLARSHIP', 'ADMISSION', 'EXAM_POLICY', 'SPORTS_POLICY'] else 'SCHOLARSHIP',
            content_raw=content_raw,
            chunks=chunks,
        )
        doc.save()

        AuditLogRecord(
            actor_id=request.user.id,
            actor_role='ADMIN',
            actor_name=request.user.full_name,
            action='POLICY_DOCUMENT_INDEXED',
            target_type='POLICY_DOCUMENT',
            target_id=str(doc.id),
            details={'title': title, 'chunks_count': len(chunks)},
        ).save()

        return Response({
            'message': f"Policy document '{title}' indexed with {len(chunks)} vector-embedded chunks.",
            'document': doc.to_dict(),
        }, status=status.HTTP_201_CREATED)


class ChatbotAssistantView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        message = request.data.get('message', '').strip()
        language = request.data.get('language', 'en').lower()

        if not message:
            return Response({'detail': 'Message text is required.'}, status=status.HTTP_400_BAD_REQUEST)

        if language not in ['en', 'hi', 'pa']:
            language = 'en'

        result = generate_policy_answer(message, language=language, user=request.user)

        session = ChatSessionDocument.objects(user_id=request.user.id).order_by('-created_at').first()
        if not session:
            session = ChatSessionDocument(user_id=request.user.id, language=language, messages=[])

        session.messages.append({
            'role': 'user',
            'content': message,
        })
        session.messages.append({
            'role': 'assistant',
            'content': result['answer'],
            'citations': result['citations'],
        })
        session.save()

        return Response({
            'answer': result['answer'],
            'citations': result['citations'],
            'language': result['language'],
        })


class ChatHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session = ChatSessionDocument.objects(user_id=request.user.id).order_by('-created_at').first()
        if not session:
            return Response([])
        return Response(session.messages)
