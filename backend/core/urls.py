from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('apps.authentication.urls')),
    path('api/v1/applications/', include('apps.applications.urls')),
    path('api/v1/documents/', include('apps.documents.urls')),
    path('api/v1/verification/', include('apps.verification.urls')),
    path('api/v1/scholarships/', include('apps.scholarships.urls')),
    path('api/v1/policies/', include('apps.policies.urls')),
    path('api/v1/analytics/', include('apps.analytics.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
