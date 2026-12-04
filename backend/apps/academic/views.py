from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsSystemAdmin, IsDepartmentAdmin, IsLecturer
from .models import (
    Faculty, Department, Programme, AcademicYear, Semester,
    CourseUnit, LecturerCourseAssignment, StudentCourseEnrolment
)
from .serializers import (
    FacultySerializer, DepartmentSerializer, ProgrammeSerializer,
    AcademicYearSerializer, SemesterSerializer, CourseUnitSerializer,
    LecturerCourseAssignmentSerializer, StudentCourseEnrolmentSerializer
)

class FacultyViewSet(viewsets.ModelViewSet):
    queryset = Faculty.objects.all()
    serializer_class = FacultySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsSystemAdmin()]
        return [permissions.IsAuthenticated()]


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.select_related('faculty').all()
    serializer_class = DepartmentSerializer
    filterset_fields = ['faculty']
    search_fields = ['code', 'name']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsDepartmentAdmin()]
        return [permissions.IsAuthenticated()]


class ProgrammeViewSet(viewsets.ModelViewSet):
    queryset = Programme.objects.select_related('department', 'department__faculty').all()
    serializer_class = ProgrammeSerializer
    filterset_fields = ['department', 'department__faculty']
    search_fields = ['code', 'name']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsDepartmentAdmin()]
        return [permissions.IsAuthenticated()]


class AcademicYearViewSet(viewsets.ModelViewSet):
    queryset = AcademicYear.objects.all()
    serializer_class = AcademicYearSerializer
    
    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsSystemAdmin()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=['get'], url_path='current')
    def get_current(self, request):
        curr = AcademicYear.objects.filter(is_current=True).first()
        if not curr:
            curr = AcademicYear.objects.first()
        if not curr:
            return Response({"error": "No academic year configured."}, status=status.HTTP_404_NOT_FOUND)
        return Response(AcademicYearSerializer(curr).data)


class SemesterViewSet(viewsets.ModelViewSet):
    queryset = Semester.objects.select_related('academic_year').all()
    serializer_class = SemesterSerializer
    filterset_fields = ['academic_year', 'is_active']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsSystemAdmin()]
        return [permissions.IsAuthenticated()]


class CourseUnitViewSet(viewsets.ModelViewSet):
    queryset = CourseUnit.objects.select_related('department').all()
    serializer_class = CourseUnitSerializer
    filterset_fields = ['department', 'recommended_year', 'recommended_semester']
    search_fields = ['code', 'title']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsDepartmentAdmin()]
        return [permissions.IsAuthenticated()]


class LecturerCourseAssignmentViewSet(viewsets.ModelViewSet):
    queryset = LecturerCourseAssignment.objects.select_related(
        'lecturer', 'lecturer__user', 'course_unit', 'academic_year', 'semester'
    ).all()
    serializer_class = LecturerCourseAssignmentSerializer
    filterset_fields = ['lecturer', 'course_unit', 'academic_year', 'semester']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsDepartmentAdmin()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=['get'], url_path='my-courses')
    def my_courses(self, request):
        user = request.user
        if not hasattr(user, 'lecturer_profile'):
            return Response({"error": "User does not have a lecturer profile."}, status=status.HTTP_400_BAD_REQUEST)
        
        assignments = LecturerCourseAssignment.objects.filter(
            lecturer=user.lecturer_profile
        ).select_related('course_unit', 'academic_year', 'semester')
        
        serializer = LecturerCourseAssignmentSerializer(assignments, many=True)
        return Response({"success": True, "data": serializer.data})


class StudentCourseEnrolmentViewSet(viewsets.ModelViewSet):
    queryset = StudentCourseEnrolment.objects.select_related(
        'student', 'course_unit', 'academic_year', 'semester'
    ).all()
    serializer_class = StudentCourseEnrolmentSerializer
    filterset_fields = ['student', 'course_unit', 'academic_year', 'semester', 'status']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsDepartmentAdmin()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=['get'], url_path='my-enrolments')
    def my_enrolments(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({"error": "User does not have a student profile."}, status=status.HTTP_400_BAD_REQUEST)

        enrolments = StudentCourseEnrolment.objects.filter(
            student=user.student_profile,
            status=StudentCourseEnrolment.Status.ACTIVE
        ).select_related('course_unit', 'academic_year', 'semester')

        serializer = StudentCourseEnrolmentSerializer(enrolments, many=True)
        return Response({"success": True, "data": serializer.data})
