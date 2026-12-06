from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    FacultyViewSet, DepartmentViewSet, ProgrammeViewSet,
    AcademicYearViewSet, SemesterViewSet, CourseUnitViewSet,
    LecturerCourseAssignmentViewSet, StudentCourseEnrolmentViewSet
)
from .bulk_import import BulkExcelImportView, BulkExcelTemplateView

router = DefaultRouter()
router.register(r'faculties', FacultyViewSet, basename='faculties')
router.register(r'departments', DepartmentViewSet, basename='departments')
router.register(r'programmes', ProgrammeViewSet, basename='programmes')
router.register(r'academic-years', AcademicYearViewSet, basename='academic-years')
router.register(r'semesters', SemesterViewSet, basename='semesters')
router.register(r'course-units', CourseUnitViewSet, basename='course-units')
router.register(r'lecturer-assignments', LecturerCourseAssignmentViewSet, basename='lecturer-assignments')
router.register(r'enrolments', StudentCourseEnrolmentViewSet, basename='enrolments')

urlpatterns = [
    path('bulk-import/<str:import_type>/', BulkExcelImportView.as_view(), name='bulk_excel_import'),
    path('bulk-template/<str:import_type>/', BulkExcelTemplateView.as_view(), name='bulk_excel_template'),
    path('', include(router.urls)),
]
