from django.urls import path
from .views import (
    DocumentUploadView,
    MyDocumentsView,
    DocumentDetailView,
    DocumentFileView,
    DocumentStatusPollingView,
)

urlpatterns = [
    path('upload/', DocumentUploadView.as_view(), name='document_upload'),
    path('my-documents/', MyDocumentsView.as_view(), name='my_documents'),
    path('status-polling/', DocumentStatusPollingView.as_view(), name='document_status_polling'),
    path('<str:doc_id>/file/', DocumentFileView.as_view(), name='document_file'),
    path('<str:doc_id>/', DocumentDetailView.as_view(), name='document_detail'),
]
