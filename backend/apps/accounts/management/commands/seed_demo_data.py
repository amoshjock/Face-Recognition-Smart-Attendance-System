from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import date, time, timedelta
from apps.accounts.models import User, StudentProfile, LecturerProfile
from apps.academic.models import (
    Faculty, Department, Programme, AcademicYear, Semester,
    CourseUnit, LecturerCourseAssignment, StudentCourseEnrolment
)
from apps.attendance.models import AttendanceSession, AttendanceRecord

class Command(BaseCommand):
    help = "Seeds initial Kampala University academic structure and demo user accounts"

    def handle(self, *args, **options):
        self.stdout.write("Seeding Kampala University Data...")

        # 1. System Administrator
        admin_user, _ = User.objects.get_or_create(
            username="ADMIN01",
            defaults={
                'email': 'admin@ku.ac.ug',
                'role': User.Role.SYSTEM_ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'must_change_password': False
            }
        )
        admin_user.set_password('admin123')
        admin_user.save()
        self.stdout.write(self.style.SUCCESS("System Admin created: ADMIN01 / admin123"))

        # 2. Faculties
        fst, _ = Faculty.objects.get_or_create(
            code="FST",
            defaults={'name': "Faculty of Science & Technology", 'description': "Computing, Engineering & Applied Sciences"}
        )
        fbm, _ = Faculty.objects.get_or_create(
            code="FBM",
            defaults={'name': "Faculty of Business & Management", 'description': "Business, Accounting & Economics"}
        )

        # 3. Department
        csit, _ = Department.objects.get_or_create(
            code="CSIT",
            defaults={'faculty': fst, 'name': "Department of Computer Science & Information Technology"}
        )

        # 4. Programmes
        bit, _ = Programme.objects.get_or_create(
            code="BIT",
            defaults={'department': csit, 'name': "Bachelor of Information Technology", 'total_years': 3}
        )
        bcs, _ = Programme.objects.get_or_create(
            code="BCS",
            defaults={'department': csit, 'name': "Bachelor of Science in Computer Science", 'total_years': 3}
        )

        # 5. Academic Year & Semester
        acad_year, _ = AcademicYear.objects.get_or_create(
            code="2026/2027",
            defaults={
                'start_date': date(2026, 8, 15),
                'end_date': date(2027, 6, 30),
                'is_current': True
            }
        )
        sem1, _ = Semester.objects.get_or_create(
            academic_year=acad_year,
            semester_number=1,
            defaults={
                'start_date': date(2026, 8, 15),
                'end_date': date(2026, 12, 20),
                'is_active': True
            }
        )
        Semester.objects.get_or_create(
            academic_year=acad_year,
            semester_number=2,
            defaults={
                'start_date': date(2027, 1, 15),
                'end_date': date(2027, 6, 20),
                'is_active': False
            }
        )

        # 6. Course Units
        c1, _ = CourseUnit.objects.get_or_create(
            code="BIT1101",
            defaults={'department': csit, 'title': "Structured Programming", 'credit_units': 4, 'recommended_year': 1, 'recommended_semester': 1}
        )
        c2, _ = CourseUnit.objects.get_or_create(
            code="BIT1102",
            defaults={'department': csit, 'title': "Computer Applications & Internet Technologies", 'credit_units': 3, 'recommended_year': 1, 'recommended_semester': 1}
        )
        c3, _ = CourseUnit.objects.get_or_create(
            code="BCS1103",
            defaults={'department': csit, 'title': "Discrete Mathematics", 'credit_units': 4, 'recommended_year': 1, 'recommended_semester': 1}
        )
        c4, _ = CourseUnit.objects.get_or_create(
            code="BIT1104",
            defaults={'department': csit, 'title': "Principles of Database Systems", 'credit_units': 4, 'recommended_year': 1, 'recommended_semester': 1}
        )

        # 7. Lecturer
        staff_id = "KUSTAFF01"
        lec_user, _ = User.objects.get_or_create(
            username=staff_id,
            defaults={'email': 's.nabakooza@ku.ac.ug', 'role': User.Role.LECTURER, 'must_change_password': True}
        )
        lec_user.set_password('Staff2026')
        lec_user.save()

        lec_profile, _ = LecturerProfile.objects.get_or_create(
            user=lec_user,
            defaults={
                'staff_id': staff_id,
                'first_name': 'Sarah',
                'last_name': 'Nabakooza',
                'title': 'Dr.',
                'department': csit
            }
        )
        self.stdout.write(self.style.SUCCESS(f"Lecturer created: {staff_id} / Staff2026"))

        # 8. Lecturer Course Assignment
        assign1, _ = LecturerCourseAssignment.objects.get_or_create(
            lecturer=lec_profile,
            course_unit=c1,
            academic_year=acad_year,
            semester=sem1,
            defaults={'cohort_group': "Day"}
        )
        assign2, _ = LecturerCourseAssignment.objects.get_or_create(
            lecturer=lec_profile,
            course_unit=c4,
            academic_year=acad_year,
            semester=sem1,
            defaults={'cohort_group': "Evening"}
        )

        # 9. Students
        students_data = [
            ("KU0049912026", "KU/REG/24/001", "Ronald", "Kintu", bit, 1),
            ("KU0049922026", "KU/REG/24/002", "Brenda", "Namubiru", bit, 1),
            ("KU0049932026", "KU/REG/24/003", "David", "Okello", bcs, 1),
            ("KU0049942026", "KU/REG/24/004", "Faith", "Atuhaire", bit, 1),
        ]

        created_students = []
        for sno, reg, fname, lname, prog, yr in students_data:
            s_user, _ = User.objects.get_or_create(
                username=sno,
                defaults={'email': f"{fname.lower()}.{lname.lower()}@student.ku.ac.ug", 'role': User.Role.STUDENT, 'must_change_password': True}
            )
            s_user.set_password("student12345")
            s_user.save()

            sp, _ = StudentProfile.objects.get_or_create(
                user=s_user,
                defaults={
                    'student_number': sno,
                    'registration_number': reg,
                    'first_name': fname,
                    'last_name': lname,
                    'programme': prog,
                    'current_study_year': yr,
                    'is_biometric_enrolled': False
                }
            )
            created_students.append(sp)

            # Enrol in BIT1101 and BIT1104
            StudentCourseEnrolment.objects.get_or_create(
                student=sp,
                course_unit=c1,
                academic_year=acad_year,
                semester=sem1,
                defaults={'status': StudentCourseEnrolment.Status.ACTIVE}
            )
            StudentCourseEnrolment.objects.get_or_create(
                student=sp,
                course_unit=c4,
                academic_year=acad_year,
                semester=sem1,
                defaults={'status': StudentCourseEnrolment.Status.ACTIVE}
            )
            self.stdout.write(self.style.SUCCESS(f"Student created: {sno} / student123"))

        # 10. Sample Attendance Session
        session, _ = AttendanceSession.objects.get_or_create(
            assignment=assign1,
            session_date=timezone.now().date(),
            defaults={
                'start_time': time(9, 0),
                'end_time': time(11, 0),
                'grace_period_minutes': 15,
                'status': AttendanceSession.Status.OPEN,
                'session_topic': "Introduction to Control Structures & Loops",
                'opened_at': timezone.now()
            }
        )
        self.stdout.write(self.style.SUCCESS(f"Sample OPEN Attendance Session created for {c1.code}"))

        self.stdout.write(self.style.SUCCESS("All Kampala University initial data seeded successfully!"))
