from django.urls import path
from .views import (
    AdminOverviewAnalyticsView,
    AuditLogListView,
    UserManagementView,
)

urlpatterns = [
    path('overview/', AdminOverviewAnalyticsView.as_view(), name='admin_analytics_overview'),
    path('audit-logs/', AuditLogListView.as_view(), name='admin_audit_logs'),
    path('users/', UserManagementView.as_view(), name='admin_users_list'),
    path('users/<str:user_id>/', UserManagementView.as_view(), name='admin_user_update'),
]
