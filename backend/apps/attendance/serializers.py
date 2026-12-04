from rest_framework import serializers
from .models import (
    AttendanceSession, AttendanceRecord, AttendanceAttempt,
    AttendanceException, AttendanceSubmission, SubmissionReview
)

class AttendanceSessionSerializer(serializers.ModelSerializer):
    course_code = serializers.CharField(source='assignment.course_unit.code', read_only=True)
    course_title = serializers.CharField(source='assignment.course_unit.title', read_only=True)
    lecturer_name = serializers.CharField(source='assignment.lecturer.full_name', read_only=True)
    cohort_group = serializers.CharField(source='assignment.cohort_group', read_only=True)
    total_enrolled = serializers.SerializerMethodField()
    present_count = serializers.SerializerMethodField()

    class Meta:
        model = AttendanceSession
        fields = [
            'id', 'assignment', 'course_code', 'course_title', 'lecturer_name',
            'cohort_group', 'session_date', 'start_time', 'end_time',
            'grace_period_minutes', 'status', 'session_topic',
            'opened_at', 'closed_at', 'total_enrolled', 'present_count', 'created_at'
        ]

    def get_total_enrolled(self, obj):
        return obj.assignment.course_unit.student_enrolments.filter(
            academic_year=obj.assignment.academic_year,
            semester=obj.assignment.semester
        ).count()

    def get_present_count(self, obj):
        return obj.records.filter(status__in=['PRESENT', 'LATE']).count()


class AttendanceRecordSerializer(serializers.ModelSerializer):
    student_number = serializers.CharField(source='student.student_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    course_code = serializers.CharField(source='session.assignment.course_unit.code', read_only=True)
    course_title = serializers.CharField(source='session.assignment.course_unit.title', read_only=True)
    session_date = serializers.DateField(source='session.session_date', read_only=True)
    lecturer_name = serializers.CharField(source='session.assignment.lecturer.full_name', read_only=True)
    verification_method_display = serializers.CharField(source='get_verification_method_display', read_only=True)
    match_percentage = serializers.SerializerMethodField()
    enrolled_face_image = serializers.SerializerMethodField()

    class Meta:
        model = AttendanceRecord
        fields = [
            'id', 'session', 'student', 'student_number', 'student_name',
            'course_code', 'course_title', 'session_date', 'lecturer_name',
            'status', 'verification_method', 'verification_method_display',
            'match_confidence', 'match_percentage', 'enrolled_face_image',
            'verified_at', 'remarks'
        ]

    def get_match_percentage(self, obj):
        return round((obj.match_confidence or 0.0) * 100, 1)

    def get_enrolled_face_image(self, obj):
        try:
            return obj.student.face_template.enrolled_face_image
        except Exception:
            return None


class LiveRosterItemSerializer(serializers.Serializer):
    student_id = serializers.UUIDField()
    student_number = serializers.CharField()
    full_name = serializers.CharField()
    status = serializers.CharField()
    verification_method = serializers.CharField(allow_null=True)
    match_confidence = serializers.FloatField(allow_null=True)
    verified_at = serializers.DateTimeField(allow_null=True)
    has_exception = serializers.BooleanField()
    exception_reason = serializers.CharField(allow_null=True)


class RecognizeAttendanceSerializer(serializers.Serializer):
    session_id = serializers.UUIDField(required=True)
    image_base64 = serializers.CharField(required=True, write_only=True)


class ManualExceptionSerializer(serializers.Serializer):
    session_id = serializers.UUIDField(required=True)
    student_id = serializers.UUIDField(required=True)
    exception_reason = serializers.ChoiceField(choices=AttendanceException.Reason.choices)
    detailed_note = serializers.CharField(required=True)
    status = serializers.ChoiceField(choices=['PRESENT', 'EXCUSED', 'LATE'], default='PRESENT')


class SubmissionReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source='reviewer.username', read_only=True)

    class Meta:
        model = SubmissionReview
        fields = ['id', 'decision', 'review_comments', 'reviewer_name', 'reviewed_at']


class AttendanceSubmissionSerializer(serializers.ModelSerializer):
    course_code = serializers.CharField(source='session.assignment.course_unit.code', read_only=True)
    course_title = serializers.CharField(source='session.assignment.course_unit.title', read_only=True)
    lecturer_name = serializers.CharField(source='submitted_by.username', read_only=True)
    session_date = serializers.DateField(source='session.session_date', read_only=True)
    reviews = SubmissionReviewSerializer(many=True, read_only=True)

    class Meta:
        model = AttendanceSubmission
        fields = [
            'id', 'session', 'course_code', 'course_title', 'lecturer_name',
            'session_date', 'submitted_at', 'total_enrolled', 'total_present',
            'total_absent', 'total_exceptions', 'current_status', 'reviews'
        ]
