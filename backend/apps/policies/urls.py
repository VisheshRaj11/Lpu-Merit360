from django.urls import path
from .views import (
    PolicyDocumentManagerView,
    ChatbotAssistantView,
    ChatHistoryView,
)

urlpatterns = [
    path('documents/', PolicyDocumentManagerView.as_view(), name='policy_documents'),
    path('chat/', ChatbotAssistantView.as_view(), name='policy_chat'),
    path('chat/history/', ChatHistoryView.as_view(), name='policy_chat_history'),
]
