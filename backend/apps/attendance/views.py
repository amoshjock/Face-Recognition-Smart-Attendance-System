from datetime import datetime, date
from django.utils import timezone
from django.db import transaction
from django.conf import settings
from rest_framework import viewsets, views, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.models import StudentProfile
from apps.academic.models import StudentCourseEnrolment
from apps.biometrics.models import FaceTemplate
from apps.biometrics.services import BiometricInferenceService, BiometricCryptoService
from apps.audit.services import AuditService
from apps.accounts.permissions import IsLecturer, IsSystemAdmin, IsDepartmentAdmin

from .models import (
    AttendanceSession, AttendanceRecord, AttendanceAttempt,
    AttendanceException, AttendanceSubmission, SubmissionReview
)
from .serializers import (
    AttendanceSessionSerializer, AttendanceRecordSerializer,
    RecognizeAttendanceSerializer, ManualExceptionSerializer,
    AttendanceSubmissionSerializer, LiveRosterItemSerializer
)

class AttendanceSessionViewSet(viewsets.ModelViewSet):
    """Lecturer and Admin management of lecture attendance sessions."""
    queryset = AttendanceSession.objects.select_related(
        'assignment', 'assignment__course_unit', 'assignment__lecturer',
        'assignment__academic_year', 'assignment__semester'
    ).all()
    serializer_class = AttendanceSessionSerializer
    filterset_fields = ['assignment', 'status', 'session_date']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'open', 'close', 'submit']:
            return [IsLecturer()]
        return [permissions.IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        # Allow Lecturer to select a course_unit directly if no LecturerCourseAssignment exists yet
        if not data.get('assignment') and data.get('course_unit') and hasattr(request.user, 'lecturer_profile'):
            from apps.academic.models import LecturerCourseAssignment, CourseUnit
            from apps.academic.bulk_import import _get_or_create_active_period
            acad_year, active_sem = _get_or_create_active_period()
            course = CourseUnit.objects.filter(id=data.get('course_unit')).first()
            if course:
                asg, _ = LecturerCourseAssignment.objects.get_or_create(
                    lecturer=request.user.lecturer_profile,
                    course_unit=course,
                    academic_year=acad_year,
                    semester=active_sem,
                    defaults={'cohort_group': 'Day'}
                )
                data['assignment'] = str(asg.id)

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_create(self, serializer):
        session = serializer.save(status=AttendanceSession.Status.SCHEDULED)
        AuditService.log(
            actor=self.request.user,
            action_type="SESSION_CREATED",
            target_entity="AttendanceSession",
            target_id=str(session.id),
            metadata={"course": session.assignment.course_unit.code, "date": str(session.session_date)}
        )

    @action(detail=True, methods=['post'], url_path='open')
    def open_session(self, request, pk=None):
        session = self.get_object()
        if session.status == AttendanceSession.Status.OPEN:
            return Response({"message": "Session is already OPEN."}, status=status.HTTP_200_OK)

        session.status = AttendanceSession.Status.OPEN
        session.opened_at = timezone.now()
        session.save(update_fields=['status', 'opened_at'])

        AuditService.log(
            actor=request.user,
            action_type="SESSION_OPENED",
            target_entity="AttendanceSession",
            target_id=str(session.id)
        )
        return Response({"success": True, "message": "Attendance session is now OPEN."})

    @action(detail=True, methods=['post'], url_path='close')
    def close_session(self, request, pk=None):
        session = self.get_object()
        session.status = AttendanceSession.Status.CLOSED
        session.closed_at = timezone.now()
        session.save(update_fields=['status', 'closed_at'])

        # Populate ABSENT records for students enrolled who did not attend
        enrolments = StudentCourseEnrolment.objects.filter(
            course_unit=session.assignment.course_unit,
            academic_year=session.assignment.academic_year,
            semester=session.assignment.semester,
            status=StudentCourseEnrolment.Status.ACTIVE
        ).select_related('student')

        existing_student_ids = set(session.records.values_list('student_id', flat=True))
        absent_records = []
        for enr in enrolments:
            if enr.student.id not in existing_student_ids:
                absent_records.append(
                    AttendanceRecord(
                        session=session,
                        student=enr.student,
                        status=AttendanceRecord.Status.ABSENT,
                        verification_method=AttendanceRecord.VerificationMethod.BIOMETRIC_FACE,
                        remarks="Did not scan during attendance window"
                    )
                )

        if absent_records:
            AttendanceRecord.objects.bulk_create(absent_records, ignore_conflicts=True)

        AuditService.log(
            actor=request.user,
            action_type="SESSION_CLOSED",
            target_entity="AttendanceSession",
            target_id=str(session.id)
        )
        return Response({"success": True, "message": "Attendance session CLOSED. Absent roster generated."})

    @action(detail=True, methods=['get'], url_path='live-roster')
    def live_roster(self, request, pk=None):
        """Returns the full student roster for the session with live status."""
        session = self.get_object()
        enrolments = StudentCourseEnrolment.objects.filter(
            course_unit=session.assignment.course_unit,
            academic_year=session.assignment.academic_year,
            semester=session.assignment.semester,
            status=StudentCourseEnrolment.Status.ACTIVE
        ).select_related('student', 'student__user')

        records_map = {
            r.student_id: r for r in session.records.select_related('exception_detail').all()
        }

        roster = []
        for enr in enrolments:
            s = enr.student
            rec = records_map.get(s.id)
            has_exception = False
            exception_reason = None
            if rec and hasattr(rec, 'exception_detail'):
                has_exception = True
                exception_reason = rec.exception_detail.get_exception_reason_display()

            face_img = None
            try:
                face_img = s.face_template.enrolled_face_image
            except Exception:
                face_img = None

            match_pct = round((rec.match_confidence or 0.0) * 100, 1) if rec else None

            roster.append({
                "student_id": s.id,
                "student_number": s.student_number,
                "full_name": s.full_name,
                "status": rec.status if rec else "NOT_YET_RECORDED",
                "verification_method": rec.get_verification_method_display() if rec else None,
                "match_confidence": rec.match_confidence if rec else None,
                "match_percentage": match_pct,
                "enrolled_face_image": face_img,
                "verified_at": rec.verified_at if rec else None,
                "has_exception": has_exception,
                "exception_reason": exception_reason,
            })

        return Response({"success": True, "data": roster})

    @action(detail=False, methods=['get'], url_path='active-for-student')
    def active_for_student(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({"error": "Only students can query active student sessions."}, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile
        # Find course units student is enrolled in
        enrolled_course_ids = StudentCourseEnrolment.objects.filter(
            student=student,
            status=StudentCourseEnrolment.Status.ACTIVE
        ).values_list('course_unit_id', flat=True)

        open_sessions = AttendanceSession.objects.filter(
            assignment__course_unit_id__in=enrolled_course_ids,
            status=AttendanceSession.Status.OPEN
        ).select_related('assignment', 'assignment__course_unit', 'assignment__lecturer')

        # Annotate whether student has already attended
        attended_session_ids = set(
            AttendanceRecord.objects.filter(
                student=student,
                session__in=open_sessions
            ).values_list('session_id', flat=True)
        )

        data = []
        for sess in open_sessions:
            item = AttendanceSessionSerializer(sess).data
            item['already_attended'] = sess.id in attended_session_ids
            data.append(item)

        return Response({"success": True, "data": data})


class AttendanceRecognizeView(views.APIView):
    """
    Central Biometric Attendance Engine.
    Executes an atomic 8-step server verification pipeline.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({"error": "Only registered students can record attendance."}, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile
        serializer = RecognizeAttendanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        session_id = serializer.validated_data['session_id']
        base64_img = serializer.validated_data['image_base64']

        # Step 1: Session Verification
        try:
            session = AttendanceSession.objects.select_related(
                'assignment', 'assignment__course_unit'
            ).get(id=session_id)
        except AttendanceSession.DoesNotExist:
            return Response({"error": "Attendance session not found."}, status=status.HTTP_404_NOT_FOUND)

        if session.status != AttendanceSession.Status.OPEN:
            return Response({"error": "This attendance session is not open for check-in."}, status=status.HTTP_400_BAD_REQUEST)

        # Step 2: Course Enrolment Verification
        is_enrolled = StudentCourseEnrolment.objects.filter(
            student=student,
            course_unit=session.assignment.course_unit,
            academic_year=session.assignment.academic_year,
            semester=session.assignment.semester,
            status=StudentCourseEnrolment.Status.ACTIVE
        ).exists()

        if not is_enrolled:
            return Response(
                {"error": f"You are not enrolled in {session.assignment.course_unit.code}."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Step 3: Duplicate Attendance Check
        if AttendanceRecord.objects.filter(session=session, student=student).exists():
            return Response(
                {"error": "Attendance has already been recorded for this lecture session."},
                status=status.HTTP_409_CONFLICT
            )

        # Step 4: Verify Biometric Enrollment
        try:
            template = student.face_template
        except FaceTemplate.DoesNotExist:
            return Response(
                {"error": "You have not completed facial biometric enrollment yet. Please complete enrollment first."},
                status=status.HTTP_412_PRECONDITION_FAILED
            )

        # Step 5: Decode & Quality / Liveness Checks
        try:
            image = BiometricInferenceService.decode_image_base64(base64_img)
        except Exception:
            return Response({"error": "Invalid camera image capture."}, status=status.HTTP_400_BAD_REQUEST)

        valid_quality, reason, quality_score = BiometricInferenceService.assess_image_quality(image)
        if not valid_quality:
            return Response({"error": reason, "code": "QUALITY_FAILURE"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        valid_liveness, liveness_reason = BiometricInferenceService.verify_passive_liveness(image)
        if not valid_liveness:
            return Response({"error": liveness_reason, "code": "LIVENESS_FAILURE"}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        # Step 6: Decrypt Enrolled Vector & Extract Live Vector
        try:
            enrolled_vector = BiometricCryptoService.decrypt_vector(
                template.encrypted_embedding,
                template.iv_nonce,
                template.auth_tag
            )
        except Exception as e:
            return Response({"error": "Biometric decryption failed. Please contact administrator."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        live_vector = BiometricInferenceService.extract_face_embedding(image)

        # Step 7: Cosine Similarity Matching
        similarity = BiometricInferenceService.calculate_similarity(enrolled_vector, live_vector)
        threshold = getattr(settings, 'BIOMETRIC_MATCH_THRESHOLD', 0.68)

        client_ip = request.META.get('REMOTE_ADDR', '')
        user_agent = request.META.get('HTTP_USER_AGENT', '')

        # Step 8: Transactional Persistence
        is_match = similarity >= threshold

        with transaction.atomic():
            AttendanceAttempt.objects.create(
                session=session,
                student=student,
                is_successful=is_match,
                failure_code=None if is_match else "SIMILARITY_BELOW_THRESHOLD",
                calculated_similarity=similarity,
                liveness_score=quality_score,
                ip_address=client_ip,
                user_agent=user_agent
            )

            match_percentage = round(similarity * 100, 1)
            match_range = BiometricInferenceService.get_match_range_label(similarity)

            if not is_match:
                return Response({
                    "success": False,
                    "error": f"Face match too low ({match_percentage}% — {match_range}). Please retry in good lighting or request manual exception.",
                    "code": "MATCH_REJECTED",
                    "match_percentage": match_percentage,
                    "match_range": match_range
                }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

            # Determine PRESENT or LATE
            record_status = AttendanceRecord.Status.PRESENT
            now_time = timezone.localtime().time()
            if now_time > session.end_time:
                record_status = AttendanceRecord.Status.LATE

            record = AttendanceRecord.objects.create(
                session=session,
                student=student,
                status=record_status,
                verification_method=AttendanceRecord.VerificationMethod.BIOMETRIC_FACE,
                match_confidence=similarity,
                remarks=f"Verified via ArcFace ({match_percentage}% — {match_range})"
            )

            AuditService.log(
                actor=user,
                action_type="ATTENDANCE_RECORDED",
                target_entity="AttendanceRecord",
                target_id=str(record.id),
                metadata={
                    "course": session.assignment.course_unit.code,
                    "status": record_status,
                    "match_percentage": match_percentage
                },
                ip_address=client_ip
            )

        return Response({
            "success": True,
            "message": f"Attendance recorded: {record_status} ({match_percentage}% Match)",
            "data": {
                "course_unit": f"{session.assignment.course_unit.code} - {session.assignment.course_unit.title}",
                "status": record_status,
                "match_percentage": match_percentage,
                "match_range": match_range,
                "verified_at": record.verified_at.isoformat()
            }
        }, status=status.HTTP_201_CREATED)


class AttendanceExceptionView(views.APIView):
    """Lecturer manual override with mandatory justification."""
    permission_classes = [IsLecturer]

    def post(self, request):
        serializer = ManualExceptionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            session = AttendanceSession.objects.get(id=data['session_id'])
            student = StudentProfile.objects.get(id=data['student_id'])
        except (AttendanceSession.DoesNotExist, StudentProfile.DoesNotExist):
            return Response({"error": "Session or student not found."}, status=status.HTTP_404_NOT_FOUND)

        with transaction.atomic():
            record, _ = AttendanceRecord.objects.update_or_create(
                session=session,
                student=student,
                defaults={
                    'status': data['status'],
                    'verification_method': AttendanceRecord.VerificationMethod.MANUAL_LECTURER_OVERRIDE,
                    'remarks': f"Manual override: {data['exception_reason']}"
                }
            )

            AttendanceException.objects.update_or_create(
                record=record,
                defaults={
                    'logged_by': request.user,
                    'exception_reason': data['exception_reason'],
                    'detailed_note': data['detailed_note'],
                    'approved_status': data['status']
                }
            )

            AuditService.log(
                actor=request.user,
                action_type="MANUAL_ATTENDANCE_EXCEPTION",
                target_entity="AttendanceRecord",
                target_id=str(record.id),
                metadata={"student": student.student_number, "reason": data['exception_reason']}
            )

        return Response({"success": True, "message": "Manual attendance exception recorded."})


class AttendanceSubmissionViewSet(viewsets.ModelViewSet):
    """Formal submission and Admin review workflow."""
    queryset = AttendanceSubmission.objects.select_related(
        'session', 'session__assignment__course_unit', 'submitted_by'
    ).prefetch_related('reviews').all()
    serializer_class = AttendanceSubmissionSerializer
    filterset_fields = ['current_status', 'session']

    @action(detail=False, methods=['post'], url_path='submit-session/(?P<session_id>[^/.]+)')
    def submit_session(self, request, session_id=None):
        try:
            session = AttendanceSession.objects.get(id=session_id)
        except AttendanceSession.DoesNotExist:
            return Response({"error": "Session not found."}, status=status.HTTP_404_NOT_FOUND)

        if session.status not in [AttendanceSession.Status.CLOSED, AttendanceSession.Status.REOPENED]:
            return Response({"error": "Session must be CLOSED before submission."}, status=status.HTTP_400_BAD_REQUEST)

        total_enrolled = session.assignment.course_unit.student_enrolments.filter(
            academic_year=session.assignment.academic_year,
            semester=session.assignment.semester
        ).count()
        total_present = session.records.filter(status__in=['PRESENT', 'LATE']).count()
        total_absent = session.records.filter(status='ABSENT').count()
        total_exceptions = session.records.filter(verification_method=AttendanceRecord.VerificationMethod.MANUAL_LECTURER_OVERRIDE).count()

        with transaction.atomic():
            submission, _ = AttendanceSubmission.objects.update_or_create(
                session=session,
                defaults={
                    'submitted_by': request.user,
                    'total_enrolled': total_enrolled,
                    'total_present': total_present,
                    'total_absent': total_absent,
                    'total_exceptions': total_exceptions,
                    'current_status': AttendanceSubmission.Status.SUBMITTED
                }
            )
            session.status = AttendanceSession.Status.SUBMITTED
            session.save(update_fields=['status'])

            AuditService.log(
                actor=request.user,
                action_type="ATTENDANCE_SUBMITTED",
                target_entity="AttendanceSubmission",
                target_id=str(submission.id)
            )

        return Response({"success": True, "message": "Attendance roster submitted to administration."})

    @action(detail=True, methods=['post'], url_path='approve')
    def approve_submission(self, request, pk=None):
        submission = self.get_object()
        comments = request.data.get('comments', 'Approved by administrator.')

        with transaction.atomic():
            submission.current_status = AttendanceSubmission.Status.APPROVED
            submission.save(update_fields=['current_status'])

            submission.session.status = AttendanceSession.Status.APPROVED
            submission.session.save(update_fields=['status'])

            SubmissionReview.objects.create(
                submission=submission,
                reviewer=request.user,
                decision=SubmissionReview.Decision.APPROVE,
                review_comments=comments
            )

            AuditService.log(
                actor=request.user,
                action_type="SUBMISSION_APPROVED",
                target_entity="AttendanceSubmission",
                target_id=str(submission.id)
            )

        return Response({"success": True, "message": "Attendance submission APPROVED."})

    @action(detail=True, methods=['post'], url_path='request-correction')
    def request_correction(self, request, pk=None):
        submission = self.get_object()
        comments = request.data.get('comments', '')
        if not comments:
            return Response({"error": "Correction remarks are mandatory."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            submission.current_status = AttendanceSubmission.Status.CORRECTION_REQUESTED
            submission.save(update_fields=['current_status'])

            submission.session.status = AttendanceSession.Status.REOPENED
            submission.session.save(update_fields=['status'])

            SubmissionReview.objects.create(
                submission=submission,
                reviewer=request.user,
                decision=SubmissionReview.Decision.REQUEST_CORRECTION,
                review_comments=comments
            )

            AuditService.log(
                actor=request.user,
                action_type="SUBMISSION_CORRECTION_REQUESTED",
                target_entity="AttendanceSubmission",
                target_id=str(submission.id),
                metadata={"remarks": comments}
            )

        return Response({"success": True, "message": "Correction requested. Session reopened for lecturer."})


class AttendanceRecordViewSet(viewsets.ReadOnlyModelViewSet):
    """Allows Admins, Lecturers, and Students to monitor attendance records within their authorized scope."""
    serializer_class = AttendanceRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['session', 'student', 'status', 'verification_method']
    search_fields = ['student__student_number', 'student__first_name', 'student__last_name', 'session__assignment__course_unit__code']

    def get_queryset(self):
        user = self.request.user
        qs = AttendanceRecord.objects.select_related(
            'student',
            'session',
            'session__assignment__course_unit',
            'session__assignment__lecturer'
        ).order_by('-verified_at')

        if user.role in ['SYSTEM_ADMIN', 'DEPARTMENT_ADMIN', 'PRIVACY_REVIEWER']:
            return qs
        if user.role == 'LECTURER' and hasattr(user, 'lecturer_profile'):
            return qs.filter(session__assignment__lecturer=user.lecturer_profile)
        if user.role == 'STUDENT' and hasattr(user, 'student_profile'):
            return qs.filter(student=user.student_profile)
        return qs.none()
