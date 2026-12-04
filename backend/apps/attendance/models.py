import uuid
from django.db import models
from django.utils import timezone

class AttendanceSession(models.Model):
    class Status(models.TextChoices):
        SCHEDULED = 'SCHEDULED', 'Scheduled'
        OPEN = 'OPEN', 'Open'
        CLOSED = 'CLOSED', 'Closed'
        SUBMITTED = 'SUBMITTED', 'Submitted'
        UNDER_REVIEW = 'UNDER_REVIEW', 'Under Review'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        REOPENED = 'REOPENED', 'Reopened for Correction'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    assignment = models.ForeignKey(
        'academic.LecturerCourseAssignment',
        on_delete=models.CASCADE,
        related_name='attendance_sessions'
    )
    session_date = models.DateField(default=timezone.now)
    start_time = models.TimeField()
    end_time = models.TimeField()
    grace_period_minutes = models.PositiveSmallIntegerField(default=15, help_text="Minutes window after start_time before student is marked LATE")
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.SCHEDULED, db_index=True)
    session_topic = models.CharField(max_length=255, blank=True, null=True)

    opened_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ku_attendance_sessions'
        ordering = ['-session_date', '-start_time']

    def __str__(self):
        return f"{self.assignment.course_unit.code} ({self.session_date} {self.start_time}) [{self.get_status_display()}]"


class AttendanceRecord(models.Model):
    class Status(models.TextChoices):
        PRESENT = 'PRESENT', 'Present'
        LATE = 'LATE', 'Late'
        ABSENT = 'ABSENT', 'Absent'
        EXCUSED = 'EXCUSED', 'Excused'
        PENDING_REVIEW = 'PENDING_REVIEW', 'Pending Review'

    class VerificationMethod(models.TextChoices):
        BIOMETRIC_FACE = 'BIOMETRIC_FACE', 'Facial Biometric Recognition'
        MANUAL_LECTURER_OVERRIDE = 'MANUAL_LECTURER_OVERRIDE', 'Manual Lecturer Override'
        ADMIN_EXCUSED = 'ADMIN_EXCUSED', 'Administrative Excuse'
        ACCESSIBILITY_FALLBACK = 'ACCESSIBILITY_FALLBACK', 'Accessibility Alternative Track'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(AttendanceSession, on_delete=models.CASCADE, related_name='records')
    student = models.ForeignKey('accounts.StudentProfile', on_delete=models.CASCADE, related_name='attendance_records')
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.PRESENT, db_index=True)
    verification_method = models.CharField(max_length=40, choices=VerificationMethod.choices, default=VerificationMethod.BIOMETRIC_FACE)
    match_confidence = models.FloatField(default=0.0)
    verified_at = models.DateTimeField(auto_now_add=True)
    remarks = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'ku_attendance_records'
        unique_together = ('session', 'student')  # Absolute prevention of duplicate attendance
        ordering = ['student__student_number']

    def __str__(self):
        return f"{self.student.student_number} - {self.session} : {self.status}"


class AttendanceAttempt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(AttendanceSession, on_delete=models.CASCADE, related_name='attempts')
    student = models.ForeignKey('accounts.StudentProfile', on_delete=models.CASCADE, related_name='recognition_attempts')
    is_successful = models.BooleanField(default=False)
    failure_code = models.CharField(max_length=60, blank=True, null=True)
    calculated_similarity = models.FloatField(default=0.0)
    liveness_score = models.FloatField(default=0.0)
    ip_address = models.CharField(max_length=60, blank=True, null=True)
    user_agent = models.TextField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ku_attendance_attempts'
        ordering = ['-timestamp']


class AttendanceException(models.Model):
    class Reason(models.TextChoices):
        CAMERA_FAILURE = 'CAMERA_FAILURE', 'Camera / Hardware Failure'
        CONNECTIVITY_ISSUE = 'CONNECTIVITY_ISSUE', 'Network Disconnection'
        ACCESSIBILITY_DISPENSATION = 'ACCESSIBILITY_DISPENSATION', 'Approved Accessibility Dispensation'
        MEDICAL_EXCUSE = 'MEDICAL_EXCUSE', 'Medical / Compassionate Excuse'
        OTHER = 'OTHER', 'Other Authorized Reason'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    record = models.OneToOneField(AttendanceRecord, on_delete=models.CASCADE, related_name='exception_detail')
    logged_by = models.ForeignKey('accounts.User', on_delete=models.PROTECT)
    exception_reason = models.CharField(max_length=40, choices=Reason.choices)
    detailed_note = models.TextField()
    approved_status = models.CharField(max_length=30, default='PRESENT')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ku_attendance_exceptions'


class AttendanceSubmission(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = 'SUBMITTED', 'Submitted'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        CORRECTION_REQUESTED = 'CORRECTION_REQUESTED', 'Correction Requested'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.OneToOneField(AttendanceSession, on_delete=models.CASCADE, related_name='submission')
    submitted_by = models.ForeignKey('accounts.User', on_delete=models.PROTECT, related_name='submitted_sessions')
    submitted_at = models.DateTimeField(auto_now_add=True)
    total_enrolled = models.PositiveIntegerField(default=0)
    total_present = models.PositiveIntegerField(default=0)
    total_absent = models.PositiveIntegerField(default=0)
    total_exceptions = models.PositiveIntegerField(default=0)
    current_status = models.CharField(max_length=30, choices=Status.choices, default=Status.SUBMITTED)

    class Meta:
        db_table = 'ku_attendance_submissions'
        ordering = ['-submitted_at']

    def __str__(self):
        return f"Submission for {self.session} [{self.current_status}]"


class SubmissionReview(models.Model):
    class Decision(models.TextChoices):
        APPROVE = 'APPROVE', 'Approve'
        REJECT = 'REJECT', 'Reject'
        REQUEST_CORRECTION = 'REQUEST_CORRECTION', 'Request Correction'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    submission = models.ForeignKey(AttendanceSubmission, on_delete=models.CASCADE, related_name='reviews')
    reviewer = models.ForeignKey('accounts.User', on_delete=models.PROTECT, related_name='reviewed_submissions')
    decision = models.CharField(max_length=30, choices=Decision.choices)
    review_comments = models.TextField()
    reviewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ku_submission_reviews'
        ordering = ['-reviewed_at']
