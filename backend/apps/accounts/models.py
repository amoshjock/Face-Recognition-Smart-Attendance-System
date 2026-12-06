import uuid
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.utils.translation import gettext_lazy as _

class UserManager(BaseUserManager):
    def create_user(self, username, password=None, **extra_fields):
        if not username:
            raise ValueError(_('The Username (Student Number / Staff ID) must be set'))
        username = username.strip().upper()
        email = extra_fields.get('email')
        if email:
            extra_fields['email'] = self.normalize_email(email)
        user = self.model(username=username, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, username, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.SYSTEM_ADMIN)
        extra_fields.setdefault('must_change_password', False)
        return self.create_user(username, password, **extra_fields)

class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        SYSTEM_ADMIN = 'SYSTEM_ADMIN', _('System Administrator')
        DEPARTMENT_ADMIN = 'DEPARTMENT_ADMIN', _('Faculty/Department Administrator')
        LECTURER = 'LECTURER', _('Lecturer')
        STUDENT = 'STUDENT', _('Student')
        PRIVACY_REVIEWER = 'PRIVACY_REVIEWER', _('Privacy & Audit Reviewer')

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = models.CharField(max_length=60, unique=True, db_index=True)
    email = models.EmailField(blank=True, null=True)
    role = models.CharField(max_length=30, choices=Role.choices, default=Role.STUDENT, db_index=True)
    
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    must_change_password = models.BooleanField(default=True)
    profile_picture = models.TextField(blank=True, null=True, help_text="Compressed base64 JPEG profile photo")

    date_joined = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'username'
    REQUIRED_FIELDS = []

    class Meta:
        db_table = 'ku_users'
        ordering = ['-date_joined']

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"


class StudentProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    student_number = models.CharField(max_length=50, unique=True, db_index=True)
    registration_number = models.CharField(max_length=50, unique=True, blank=True, null=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    programme = models.ForeignKey('academic.Programme', on_delete=models.PROTECT, related_name='students')
    current_study_year = models.PositiveSmallIntegerField(default=1)
    is_biometric_enrolled = models.BooleanField(default=False)
    alternative_attendance_track = models.BooleanField(default=False, help_text="Exempt from biometric scan due to approved dispensation")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ku_student_profiles'
        ordering = ['student_number']

    def __str__(self):
        return f"{self.student_number} - {self.first_name} {self.last_name}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


class LecturerProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='lecturer_profile')
    staff_id = models.CharField(max_length=50, unique=True, db_index=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    title = models.CharField(max_length=30, default="Mr.")
    department = models.ForeignKey('academic.Department', on_delete=models.PROTECT, related_name='lecturers')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ku_lecturer_profiles'
        ordering = ['staff_id']

    def __str__(self):
        return f"{self.title} {self.first_name} {self.last_name} ({self.staff_id})"

    @property
    def full_name(self):
        return f"{self.title} {self.first_name} {self.last_name}"


class DepartmentAdminProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='dept_admin_profile')
    department = models.ForeignKey('academic.Department', on_delete=models.PROTECT, related_name='administrators')
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ku_dept_admin_profiles'

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.department.code} Admin)"


class SystemBranding(models.Model):
    """Singleton institutional branding settings (Admin-configurable System Logo, App Icon & Login Slides)."""
    id = models.PositiveSmallIntegerField(primary_key=True, default=1, editable=False)
    institution_name = models.CharField(max_length=150, default="Kampala University")
    logo_image = models.TextField(blank=True, null=True, help_text="Compressed base64 PNG/JPEG system logo")
    login_bg_slide_1 = models.TextField(blank=True, null=True, help_text="Login background slide 1 (base64 JPEG)")
    login_bg_slide_2 = models.TextField(blank=True, null=True, help_text="Login background slide 2 (base64 JPEG)")
    login_bg_slide_3 = models.TextField(blank=True, null=True, help_text="Login background slide 3 (base64 JPEG)")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ku_system_branding'

    def __str__(self):
        return f"SystemBranding ({self.institution_name})"
