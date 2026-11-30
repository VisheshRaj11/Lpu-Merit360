from django.urls import path
from .views import (
    MyScholarshipResultView,
    ScholarshipSimulatorView,
    AdminScholarshipRulesView,
    ExternalSchemesView,
    ScholarshipRoadmapView,
)

urlpatterns = [
    path('my-result/', MyScholarshipResultView.as_view(), name='scholarship_my_result'),
    path('simulate/', ScholarshipSimulatorView.as_view(), name='scholarship_simulate'),
    path('rules/', AdminScholarshipRulesView.as_view(), name='admin_scholarship_rules'),
    path('external-schemes/', ExternalSchemesView.as_view(), name='scholarship_external_schemes'),
    path('roadmap/', ScholarshipRoadmapView.as_view(), name='scholarship_roadmap'),
]
