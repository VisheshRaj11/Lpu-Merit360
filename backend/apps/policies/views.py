import re
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny

from apps.authentication.permissions import IsAdmin
from database.models import (
    PolicyDocumentRecord,
    PolicyChunk,
    ChatSessionDocument,
    AuditLogRecord
)
from ai.chatbot_graph import generate_policy_answer

class PolicyDocumentManagerView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdmin()]

    def get(self, request):
        docs = PolicyDocumentRecord.objects().order_by('-uploaded_at')
        return Response([d.to_dict() for d in docs])

    def post(self, request):
        title = request.data.get('title', '').strip()
        category = request.data.get('category', 'SCHOLARSHIP')
        content_raw = request.data.get('content', '').strip()

        if not title or not content_raw:
            return Response({'detail': 'Title and content text are required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Chunk content into paragraphs/sections
        paragraphs = [p.strip() for p in content_raw.split('\n\n') if len(p.strip()) > 30]
        chunks = []

        for idx, para in enumerate(paragraphs):
            # Extract possible section header
            sec_match = re.search(r'^(?:Clause|Section|§|\d+\.)\s*([^\n:]+)', para, re.IGNORECASE)
            sec_title = f"Section {sec_match.group(1)}" if sec_match else f"Clause {idx + 1}"

            chunks.append(PolicyChunk(
                chunk_id=f"chunk_{idx + 1}",
                text=para,
                section=sec_title,
                page=(idx // 3) + 1,
            ))

        doc = PolicyDocumentRecord(
            title=title,
            category=category,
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
            'message': f"Policy document '{title}' indexed with {len(chunks)} chunks.",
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

        result = generate_policy_answer(message, language=language)

        # Record in chat session history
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
