from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AttendanceSessionViewSet, AttendanceRecordViewSet, AttendanceRecognizeView,
    AttendanceExceptionView, AttendanceSubmissionViewSet
)

router = DefaultRouter()
router.register(r'sessions', AttendanceSessionViewSet, basename='attendance-sessions')
router.register(r'records', AttendanceRecordViewSet, basename='attendance-records')
router.register(r'submissions', AttendanceSubmissionViewSet, basename='attendance-submissions')

urlpatterns = [
    path('recognize/', AttendanceRecognizeView.as_view(), name='attendance_recognize'),
    path('exceptions/', AttendanceExceptionView.as_view(), name='attendance_exceptions'),
    path('', include(router.urls)),
]
