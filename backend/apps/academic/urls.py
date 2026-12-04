from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    FacultyViewSet, DepartmentViewSet, ProgrammeViewSet,
    AcademicYearViewSet, SemesterViewSet, CourseUnitViewSet,
    LecturerCourseAssignmentViewSet, StudentCourseEnrolmentViewSet
)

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
    path('', include(router.urls)),
]
