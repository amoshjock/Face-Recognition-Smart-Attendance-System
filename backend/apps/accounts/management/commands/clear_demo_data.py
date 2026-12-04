from django.core.management.base import BaseCommand
from apps.accounts.models import User, StudentProfile, LecturerProfile, DepartmentAdminProfile
from apps.academic.models import (
    Faculty, Department, Programme, AcademicYear, Semester,
    CourseUnit, LecturerCourseAssignment, StudentCourseEnrolment
)
from apps.attendance.models import (
    AttendanceSession, AttendanceRecord, AttendanceAttempt,
    AttendanceException, AttendanceSubmission, SubmissionReview
)
from apps.biometrics.models import FaceTemplate
from apps.audit.models import AuditEvent

class Command(BaseCommand):
    help = "Removes demo test records from the database to allow clean real-world testing"

    def handle(self, *args, **options):
        self.stdout.write("Clearing demo attendance records, submissions and biometrics...")
        
        # Clear attendance & biometrics
        AttendanceAttempt.objects.all().delete()
        AttendanceException.objects.all().delete()
        AttendanceRecord.objects.all().delete()
        SubmissionReview.objects.all().delete()
        AttendanceSubmission.objects.all().delete()
        AttendanceSession.objects.all().delete()
        FaceTemplate.objects.all().delete()
        AuditEvent.objects.all().delete()

        # Clear enrollments & assignments
        StudentCourseEnrolment.objects.all().delete()
        LecturerCourseAssignment.objects.all().delete()

        # Clear demo student and lecturer profiles
        StudentProfile.objects.all().delete()
        LecturerProfile.objects.all().delete()
        DepartmentAdminProfile.objects.all().delete()

        # Delete non-admin users
        User.objects.filter(role__in=[User.Role.STUDENT, User.Role.LECTURER, User.Role.DEPARTMENT_ADMIN]).delete()

        # Ensure at least one clean System Administrator exists for real testing
        admin_user, created = User.objects.get_or_create(
            username="ADMIN01",
            defaults={
                'email': 'admin@ku.ac.ug',
                'role': User.Role.SYSTEM_ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'must_change_password': False
            }
        )
        if not created:
            admin_user.set_password('admin123')
            admin_user.must_change_password = False
            admin_user.save()
        else:
            admin_user.set_password('admin123')
            admin_user.save()

        self.stdout.write(self.style.SUCCESS("All demo student, lecturer, biometric, and attendance records cleared successfully!"))
        self.stdout.write(self.style.SUCCESS("Ready for real testing. System Admin credentials: ADMIN01 / admin123"))
