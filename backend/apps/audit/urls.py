from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AuditEventViewSet

router = DefaultRouter()
router.register(r'logs', AuditEventViewSet, basename='audit-logs')

urlpatterns = [
    path('', include(router.urls)),
]
