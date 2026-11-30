from django.urls import path
from .views import MyApplicationView, MyProfileView, ApplicationStatusView

urlpatterns = [
    path('my-application/', MyApplicationView.as_view(), name='my_application'),
    path('my-profile/', MyProfileView.as_view(), name='my_profile'),
    path('status/', ApplicationStatusView.as_view(), name='application_status'),
]
