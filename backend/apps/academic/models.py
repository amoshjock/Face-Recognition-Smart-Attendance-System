import uuid
from django.db import models

class Faculty(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=20, unique=True, db_index=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'ku_faculties'
        verbose_name_plural = 'Faculties'
        ordering = ['code']

    def __str__(self):
        return f"{self.name} ({self.code})"


class Department(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    faculty = models.ForeignKey(Faculty, on_delete=models.CASCADE, related_name='departments')
    code = models.CharField(max_length=20, unique=True, db_index=True)
    name = models.CharField(max_length=200)

    class Meta:
        db_table = 'ku_departments'
        ordering = ['code']

    def __str__(self):
        return f"{self.name} ({self.code})"


class Programme(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='programmes')
    code = models.CharField(max_length=20, unique=True, db_index=True)
    name = models.CharField(max_length=200)
    total_years = models.PositiveSmallIntegerField(default=3)

    class Meta:
        db_table = 'ku_programmes'
        ordering = ['code']

    def __str__(self):
        return f"{self.name} ({self.code})"


class AcademicYear(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=20, unique=True, help_text="e.g. 2026/2027")
    start_date = models.DateField()
    end_date = models.DateField()
    is_current = models.BooleanField(default=False)

    class Meta:
        db_table = 'ku_academic_years'
        ordering = ['-start_date']

    def __str__(self):
        return self.code

    def save(self, *args, **kwargs):
        if self.is_current:
            AcademicYear.objects.exclude(id=self.id).update(is_current=False)
        super().save(*args, **kwargs)


class Semester(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE, related_name='semesters')
    semester_number = models.PositiveSmallIntegerField(choices=((1, 'Semester 1'), (2, 'Semester 2')))
    start_date = models.DateField()
    end_date = models.DateField()
    is_active = models.BooleanField(default=False)

    class Meta:
        db_table = 'ku_semesters'
        unique_together = ('academic_year', 'semester_number')
        ordering = ['academic_year', 'semester_number']

    def __str__(self):
        return f"{self.academic_year.code} - Semester {self.semester_number}"

    def save(self, *args, **kwargs):
        if self.is_active:
            Semester.objects.exclude(id=self.id).update(is_active=False)
        super().save(*args, **kwargs)


class CourseUnit(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='course_units')
    code = models.CharField(max_length=30, unique=True, db_index=True)
    title = models.CharField(max_length=250)
    credit_units = models.PositiveSmallIntegerField(default=3)
    recommended_year = models.PositiveSmallIntegerField(default=1)
    recommended_semester = models.PositiveSmallIntegerField(default=1)

    class Meta:
        db_table = 'ku_course_units'
        ordering = ['code']

    def __str__(self):
        return f"{self.code} - {self.title}"


class LecturerCourseAssignment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    lecturer = models.ForeignKey('accounts.LecturerProfile', on_delete=models.CASCADE, related_name='course_assignments')
    course_unit = models.ForeignKey(CourseUnit, on_delete=models.CASCADE, related_name='lecturer_assignments')
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE)
    semester = models.ForeignKey(Semester, on_delete=models.CASCADE)
    cohort_group = models.CharField(max_length=50, default="Day", help_text="e.g. Day, Evening, Weekend")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ku_lecturer_course_assignments'
        unique_together = ('lecturer', 'course_unit', 'academic_year', 'semester', 'cohort_group')
        ordering = ['-academic_year', 'course_unit__code']

    def __str__(self):
        return f"{self.course_unit.code} ({self.cohort_group}) - {self.lecturer.full_name}"


class StudentCourseEnrolment(models.Model):
    class Status(models.TextChoices):
        ACTIVE = 'ACTIVE', 'Active'
        DROPPED = 'DROPPED', 'Dropped'
        COMPLETED = 'COMPLETED', 'Completed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey('accounts.StudentProfile', on_delete=models.CASCADE, related_name='course_enrolments')
    course_unit = models.ForeignKey(CourseUnit, on_delete=models.CASCADE, related_name='student_enrolments')
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE)
    semester = models.ForeignKey(Semester, on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    enrolled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ku_student_course_enrolments'
        unique_together = ('student', 'course_unit', 'academic_year', 'semester')
        ordering = ['-academic_year', 'course_unit__code']

    def __str__(self):
        return f"{self.student.student_number} -> {self.course_unit.code} ({self.academic_year.code})"
