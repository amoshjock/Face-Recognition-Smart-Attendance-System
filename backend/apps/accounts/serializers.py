from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.password_validation import validate_password
from .models import User, StudentProfile, LecturerProfile, DepartmentAdminProfile

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Normalize username to uppercase and strip whitespace
        username = attrs.get('username', '').strip().upper()
        password = attrs.get('password', '').strip()
        attrs['username'] = username

        # For newly registered accounts on first login (must_change_password=True),
        # tolerate casing variations on the initial temporary password only.
        try:
            u = User.objects.get(username=username)
            if u.must_change_password:
                if u.role == User.Role.STUDENT and password.lower() == 'student12345' and u.check_password('student12345'):
                    password = 'student12345'
                elif u.role == User.Role.LECTURER and password.lower() == 'staff2026' and u.check_password('Staff2026'):
                    password = 'Staff2026'
        except User.DoesNotExist:
            pass

        attrs['password'] = password
        data = super().validate(attrs)
        
        user = self.user
        profile_data = {}
        if hasattr(user, 'student_profile'):
            sp = user.student_profile
            profile_data = {
                'student_id': str(sp.id),
                'student_number': sp.student_number,
                'registration_number': sp.registration_number,
                'first_name': sp.first_name,
                'last_name': sp.last_name,
                'full_name': sp.full_name,
                'programme_id': str(sp.programme.id) if sp.programme else None,
                'programme_name': sp.programme.name if sp.programme else None,
                'current_study_year': sp.current_study_year,
                'is_biometric_enrolled': sp.is_biometric_enrolled,
                'alternative_attendance_track': sp.alternative_attendance_track,
            }
        elif hasattr(user, 'lecturer_profile'):
            lp = user.lecturer_profile
            profile_data = {
                'lecturer_id': str(lp.id),
                'staff_id': lp.staff_id,
                'first_name': lp.first_name,
                'last_name': lp.last_name,
                'full_name': lp.full_name,
                'title': lp.title,
                'department_id': str(lp.department.id) if lp.department else None,
                'department_name': lp.department.name if lp.department else None,
            }
        elif hasattr(user, 'dept_admin_profile'):
            dap = user.dept_admin_profile
            profile_data = {
                'admin_id': str(dap.id),
                'first_name': dap.first_name,
                'last_name': dap.last_name,
                'department_id': str(dap.department.id) if dap.department else None,
                'department_name': dap.department.name if dap.department else None,
            }

        data['user'] = {
            'id': str(user.id),
            'username': user.username,
            'email': user.email,
            'role': user.role,
            'must_change_password': user.must_change_password,
            'profile_picture': user.profile_picture,
            'profile': profile_data
        }
        return data


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)
    confirm_password = serializers.CharField(required=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        if attrs['new_password'] in ['student123', 'student12345', 'Staff2026', 'admin123', 'lecturer123']:
            raise serializers.ValidationError({"new_password": "You cannot use a default temporary password."})
        validate_password(attrs['new_password'])
        return attrs


class ChangeUsernameSerializer(serializers.Serializer):
    new_username = serializers.CharField(required=True, min_length=3, max_length=60)
    current_password = serializers.CharField(required=True)

    def validate_new_username(self, value):
        normalized = value.strip().upper()
        if not normalized or len(normalized) < 3:
            raise serializers.ValidationError("Username must be at least 3 characters.")
        if ' ' in normalized:
            raise serializers.ValidationError("Username cannot contain spaces.")
        return normalized


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'is_active', 'must_change_password', 'profile_picture', 'date_joined']
        read_only_fields = ['id', 'date_joined']


class StudentProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    is_active = serializers.BooleanField(source='user.is_active', read_only=True)
    full_name = serializers.CharField(read_only=True)
    programme_name = serializers.CharField(source='programme.name', read_only=True)
    department_name = serializers.CharField(source='programme.department.name', read_only=True)
    enrolled_face_image = serializers.SerializerMethodField()

    class Meta:
        model = StudentProfile
        fields = [
            'id', 'user_id', 'username', 'email', 'is_active',
            'student_number', 'registration_number',
            'first_name', 'last_name', 'full_name', 'programme', 'programme_name',
            'department_name', 'current_study_year', 'is_biometric_enrolled',
            'enrolled_face_image', 'alternative_attendance_track', 'created_at'
        ]

    def get_enrolled_face_image(self, obj):
        try:
            return obj.face_template.enrolled_face_image
        except Exception:
            return None


class LecturerProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    is_active = serializers.BooleanField(source='user.is_active', read_only=True)
    full_name = serializers.CharField(read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)

    class Meta:
        model = LecturerProfile
        fields = [
            'id', 'user_id', 'username', 'email', 'is_active',
            'staff_id', 'title', 'first_name',
            'last_name', 'full_name', 'department', 'department_name', 'created_at'
        ]
