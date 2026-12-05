from rest_framework import serializers
from .models import (
    Faculty, Department, Programme, AcademicYear, Semester,
    CourseUnit, LecturerCourseAssignment, StudentCourseEnrolment
)

class FacultySerializer(serializers.ModelSerializer):
    departments_count = serializers.IntegerField(source='departments.count', read_only=True)

    class Meta:
        model = Faculty
        fields = ['id', 'code', 'name', 'description', 'departments_count']


class DepartmentSerializer(serializers.ModelSerializer):
    faculty_name = serializers.CharField(source='faculty.name', read_only=True)
    faculty_code = serializers.CharField(source='faculty.code', read_only=True)

    class Meta:
        model = Department
        fields = ['id', 'faculty', 'faculty_code', 'faculty_name', 'code', 'name']


class ProgrammeSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    faculty_id = serializers.UUIDField(source='department.faculty.id', read_only=True)
    faculty_name = serializers.CharField(source='department.faculty.name', read_only=True)

    class Meta:
        model = Programme
        fields = ['id', 'department', 'department_name', 'faculty_id', 'faculty_name', 'code', 'name', 'total_years']


class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicYear
        fields = ['id', 'code', 'start_date', 'end_date', 'is_current']


class SemesterSerializer(serializers.ModelSerializer):
    academic_year_code = serializers.CharField(source='academic_year.code', read_only=True)

    class Meta:
        model = Semester
        fields = ['id', 'academic_year', 'academic_year_code', 'semester_number', 'start_date', 'end_date', 'is_active']


class CourseUnitSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    department_code = serializers.CharField(source='department.code', read_only=True)

    class Meta:
        model = CourseUnit
        fields = [
            'id', 'department', 'department_code', 'department_name',
            'code', 'title', 'credit_units', 'recommended_year', 'recommended_semester'
        ]


class LecturerCourseAssignmentSerializer(serializers.ModelSerializer):
    lecturer_name = serializers.CharField(source='lecturer.full_name', read_only=True)
    lecturer_staff_id = serializers.CharField(source='lecturer.staff_id', read_only=True)
    course_code = serializers.CharField(source='course_unit.code', read_only=True)
    course_title = serializers.CharField(source='course_unit.title', read_only=True)
    academic_year_code = serializers.CharField(source='academic_year.code', read_only=True)
    semester_number = serializers.IntegerField(source='semester.semester_number', read_only=True)
    enrolled_students_count = serializers.SerializerMethodField()

    class Meta:
        model = LecturerCourseAssignment
        fields = [
            'id', 'lecturer', 'lecturer_name', 'lecturer_staff_id',
            'course_unit', 'course_code', 'course_title',
            'academic_year', 'academic_year_code', 'semester', 'semester_number',
            'cohort_group', 'enrolled_students_count', 'created_at'
        ]

    def get_enrolled_students_count(self, obj):
        return StudentCourseEnrolment.objects.filter(
            course_unit=obj.course_unit,
            academic_year=obj.academic_year,
            semester=obj.semester,
            status=StudentCourseEnrolment.Status.ACTIVE
        ).count()


class StudentCourseEnrolmentSerializer(serializers.ModelSerializer):
    student_number = serializers.CharField(source='student.student_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    course_code = serializers.CharField(source='course_unit.code', read_only=True)
    course_title = serializers.CharField(source='course_unit.title', read_only=True)
    academic_year_code = serializers.CharField(source='academic_year.code', read_only=True)
    semester_number = serializers.IntegerField(source='semester.semester_number', read_only=True)

    class Meta:
        model = StudentCourseEnrolment
        fields = [
            'id', 'student', 'student_number', 'student_name',
            'course_unit', 'course_code', 'course_title',
            'academic_year', 'academic_year_code', 'semester', 'semester_number',
            'status', 'enrolled_at'
        ]
