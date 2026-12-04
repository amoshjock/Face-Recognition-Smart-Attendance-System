from django.http import HttpResponse
from django.utils import timezone
from django.db.models import Count, Q
from rest_framework import views, status, permissions
from rest_framework.response import Response

from apps.accounts.models import User, StudentProfile, LecturerProfile
from apps.academic.models import Faculty, Department, CourseUnit, StudentCourseEnrolment, LecturerCourseAssignment
from apps.attendance.models import AttendanceSession, AttendanceRecord, AttendanceSubmission
from .services import ReportGeneratorService

class DashboardStatsView(views.APIView):
    """Provides consolidated analytics for each user role."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role = user.role

        if role == User.Role.SYSTEM_ADMIN:
            total_students = StudentProfile.objects.count()
            total_lecturers = LecturerProfile.objects.count()
            total_courses = CourseUnit.objects.count()
            open_sessions = AttendanceSession.objects.filter(status=AttendanceSession.Status.OPEN).count()
            pending_submissions = AttendanceSubmission.objects.filter(current_status=AttendanceSubmission.Status.SUBMITTED).count()
            total_records = AttendanceRecord.objects.count()
            present_records = AttendanceRecord.objects.filter(status__in=['PRESENT', 'LATE']).count()
            rate = round((present_records / total_records * 100), 1) if total_records > 0 else 0.0

            return Response({
                "success": True,
                "data": {
                    "total_students": total_students,
                    "total_lecturers": total_lecturers,
                    "total_courses": total_courses,
                    "open_sessions": open_sessions,
                    "pending_submissions": pending_submissions,
                    "attendance_rate": rate,
                    "biometric_enrolled_count": StudentProfile.objects.filter(is_biometric_enrolled=True).count(),
                }
            })

        elif role == User.Role.LECTURER:
            lp = getattr(user, 'lecturer_profile', None)
            if not lp:
                return Response({"error": "No lecturer profile found."}, status=status.HTTP_400_BAD_REQUEST)

            assignments = LecturerCourseAssignment.objects.filter(lecturer=lp)
            total_courses = assignments.count()
            sessions = AttendanceSession.objects.filter(assignment__in=assignments)
            today_sessions = sessions.filter(session_date=timezone.now().date()).count()
            pending_submissions = sessions.filter(status=AttendanceSession.Status.CLOSED).count()

            return Response({
                "success": True,
                "data": {
                    "assigned_courses": total_courses,
                    "today_sessions": today_sessions,
                    "pending_submissions": pending_submissions,
                    "total_sessions_conducted": sessions.filter(status=AttendanceSession.Status.APPROVED).count()
                }
            })

        elif role == User.Role.STUDENT:
            sp = getattr(user, 'student_profile', None)
            if not sp:
                return Response({"error": "No student profile found."}, status=status.HTTP_400_BAD_REQUEST)

            enrolments = StudentCourseEnrolment.objects.filter(student=sp, status=StudentCourseEnrolment.Status.ACTIVE)
            course_ids = enrolments.values_list('course_unit_id', flat=True)
            total_sessions = AttendanceSession.objects.filter(assignment__course_unit_id__in=course_ids).count()
            records = AttendanceRecord.objects.filter(student=sp)
            present_count = records.filter(status__in=['PRESENT', 'LATE']).count()
            rate = round((present_count / total_sessions * 100), 1) if total_sessions > 0 else 100.0

            return Response({
                "success": True,
                "data": {
                    "enrolled_courses": enrolments.count(),
                    "attendance_rate": rate,
                    "present_count": present_count,
                    "total_sessions": total_sessions,
                    "is_biometric_enrolled": sp.is_biometric_enrolled,
                    "exam_eligible": rate >= 75.0
                }
            })

        return Response({"success": True, "data": {}})


class SessionPdfExportView(views.APIView):
    """Downloads official Kampala University PDF attendance sheet for a session (optional ?status=PRESENT|ABSENT|LATE|EXCUSED)."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, session_id):
        try:
            session = AttendanceSession.objects.select_related(
                'assignment', 'assignment__course_unit', 'assignment__lecturer',
                'assignment__academic_year', 'assignment__semester'
            ).get(id=session_id)
        except AttendanceSession.DoesNotExist:
            return Response({"error": "Session not found."}, status=status.HTTP_404_NOT_FOUND)

        status_filter = request.query_params.get('status', 'ALL').upper()
        pdf_bytes = ReportGeneratorService.generate_session_pdf(session, status_filter=status_filter)
        filename = f"KU_Attendance_{session.assignment.course_unit.code}_{session.session_date}_{status_filter}.pdf"
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


class AdminFilteredAttendancePdfView(views.APIView):
    """Allows Admins to download attendance records in PDF filtered by condition: ALL, PRESENT, ABSENT, LATE, EXCUSED."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in [User.Role.SYSTEM_ADMIN, User.Role.DEPARTMENT_ADMIN, User.Role.PRIVACY_REVIEWER]:
            return Response({"error": "Administrator access required."}, status=status.HTTP_403_FORBIDDEN)

        status_filter = request.query_params.get('status', 'ALL').upper()
        records_qs = AttendanceRecord.objects.select_related(
            'student',
            'student__face_template',
            'session',
            'session__assignment__course_unit'
        ).order_by('-session__session_date', 'student__student_number')

        if status_filter in ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']:
            records_qs = records_qs.filter(status=status_filter)

        pdf_bytes = ReportGeneratorService.generate_filtered_attendance_pdf(records_qs, status_filter=status_filter)
        filename = f"KU_Admin_Attendance_{status_filter}_{timezone.now().date()}.pdf"
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


class CourseExcelExportView(views.APIView):
    """Downloads Excel attendance matrix for all lectures in an assignment."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, assignment_id):
        try:
            assignment = LecturerCourseAssignment.objects.select_related(
                'course_unit', 'lecturer', 'academic_year', 'semester'
            ).get(id=assignment_id)
        except LecturerCourseAssignment.DoesNotExist:
            return Response({"error": "Course assignment not found."}, status=status.HTTP_404_NOT_FOUND)

        excel_bytes = ReportGeneratorService.generate_course_excel(assignment)
        filename = f"KU_Register_{assignment.course_unit.code}_{assignment.academic_year.code}.xlsx"
        response = HttpResponse(
            excel_bytes,
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response
