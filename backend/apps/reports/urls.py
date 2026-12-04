from django.urls import path
from .views import (
    DashboardStatsView,
    SessionPdfExportView,
    AdminFilteredAttendancePdfView,
    CourseExcelExportView
)

urlpatterns = [
    path('dashboard-stats/', DashboardStatsView.as_view(), name='dashboard_stats'),
    path('session-pdf/<uuid:session_id>/', SessionPdfExportView.as_view(), name='session_pdf'),
    path('attendance-pdf/', AdminFilteredAttendancePdfView.as_view(), name='admin_attendance_pdf'),
    path('course-excel/<uuid:assignment_id>/', CourseExcelExportView.as_view(), name='course_excel'),
]
