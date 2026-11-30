from django.urls import path
from .views import OfficerQueueView, OfficerReviewActionView

urlpatterns = [
    path('queue/', OfficerQueueView.as_view(), name='officer_queue'),
    path('review/<str:doc_id>/', OfficerReviewActionView.as_view(), name='officer_review_action'),
]
