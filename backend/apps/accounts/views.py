import io
import base64
from PIL import Image, ImageOps
from django.http import HttpResponse, JsonResponse
from rest_framework import status, views, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from django.db import transaction
from apps.audit.services import AuditService
from .models import User, StudentProfile, LecturerProfile, SystemBranding
from .serializers import (
    CustomTokenObtainPairSerializer,
    ChangePasswordSerializer,
    ChangeUsernameSerializer,
    UserSerializer,
    StudentProfileSerializer,
    LecturerProfileSerializer
)
from .permissions import IsSystemAdmin, IsDepartmentAdmin


class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT login endpoint that returns authenticated user details & role."""
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]


class ChangePasswordView(views.APIView):
    """Enforces mandatory first-login password change or user self-service change."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user

        old_pw = serializer.validated_data['old_password'].strip()
        valid_old = user.check_password(old_pw)
        if not valid_old and user.must_change_password:
            if user.role == User.Role.STUDENT and old_pw.lower() == 'student12345':
                valid_old = user.check_password('student12345')
            elif user.role == User.Role.LECTURER and old_pw.lower() == 'staff2026':
                valid_old = user.check_password('Staff2026')

        if not valid_old:
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(serializer.validated_data['new_password'])
        user.must_change_password = False
        user.save()

        AuditService.log(
            actor=user,
            action_type="PASSWORD_CHANGED",
            target_entity="User",
            target_id=str(user.id),
            ip_address=request.META.get('REMOTE_ADDR', '')
        )

        return Response({
            "success": True,
            "message": "Password changed successfully. Your account is fully active."
        }, status=status.HTTP_200_OK)


class ChangeUsernameView(views.APIView):
    """Allows System Administrators to change their login username securely."""
    permission_classes = [IsSystemAdmin]

    def post(self, request):
        serializer = ChangeUsernameSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        new_username = serializer.validated_data['new_username']
        current_password = serializer.validated_data['current_password']

        if not user.check_password(current_password):
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_username == user.username:
            return Response(
                {"error": "New username is the same as your current username."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(username=new_username).exclude(id=user.id).exists():
            return Response(
                {"error": f"Username '{new_username}' is already taken."},
                status=status.HTTP_400_BAD_REQUEST
            )

        old_username = user.username
        user.username = new_username
        user.save(update_fields=['username', 'updated_at'])

        AuditService.log(
            actor=user,
            action_type="ADMIN_USERNAME_CHANGED",
            target_entity="User",
            target_id=str(user.id),
            metadata={"old_username": old_username, "new_username": new_username},
            ip_address=request.META.get('REMOTE_ADDR', '')
        )

        return Response({
            "success": True,
            "username": user.username,
            "message": f"Username saved as '{user.username}'. Use this username for your next login."
        }, status=status.HTTP_200_OK)


class CurrentUserProfileView(views.APIView):
    """Returns the authenticated user's detailed profile and academic role."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        serializer = UserSerializer(user)
        data = serializer.data

        if hasattr(user, 'student_profile'):
            data['student_profile'] = StudentProfileSerializer(user.student_profile).data
        elif hasattr(user, 'lecturer_profile'):
            data['lecturer_profile'] = LecturerProfileSerializer(user.lecturer_profile).data

        return Response({"success": True, "data": data})


class StudentViewSet(viewsets.ModelViewSet):
    """System and Department Admin management of Student profiles (CRUD + Activate/Deactivate)."""
    queryset = StudentProfile.objects.select_related('user', 'programme', 'programme__department').all()
    serializer_class = StudentProfileSerializer
    permission_classes = [IsDepartmentAdmin]
    filterset_fields = ['programme', 'current_study_year', 'is_biometric_enrolled', 'user__is_active']
    search_fields = ['student_number', 'registration_number', 'first_name', 'last_name']

    def create(self, request, *args, **kwargs):
        data = request.data
        student_number = data.get('student_number', '').strip().upper()
        if not student_number:
            return Response({"error": "Student Number (e.g. KU0049912026) is required."}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=student_number).exists() or StudentProfile.objects.filter(student_number=student_number).exists():
            return Response({"error": f"A user with Student Number '{student_number}' already exists."}, status=status.HTTP_400_BAD_REQUEST)

        programme_id = data.get('programme')
        if not programme_id:
            return Response({"error": "Academic Programme is required."}, status=status.HTTP_400_BAD_REQUEST)

        reg_no = data.get('registration_number', '').strip() or None
        email = data.get('email', '').strip() or None

        with transaction.atomic():
            user = User.objects.create_user(
                username=student_number,
                password='student12345',
                role=User.Role.STUDENT,
                must_change_password=True,
                email=email,
                is_active=True
            )

            profile = StudentProfile.objects.create(
                user=user,
                student_number=student_number,
                registration_number=reg_no,
                first_name=data.get('first_name', '').strip(),
                last_name=data.get('last_name', '').strip(),
                programme_id=programme_id,
                current_study_year=int(data.get('current_study_year', 1)),
                alternative_attendance_track=bool(data.get('alternative_attendance_track', False))
            )

            AuditService.log(
                actor=request.user,
                action_type="STUDENT_CREATED",
                target_entity="StudentProfile",
                target_id=str(profile.id),
                metadata={"student_number": student_number},
                ip_address=request.META.get('REMOTE_ADDR', '')
            )

        serializer = self.get_serializer(profile)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        data = request.data

        with transaction.atomic():
            if 'student_number' in data:
                new_sno = data.get('student_number', '').strip().upper()
                if new_sno and new_sno != instance.student_number:
                    if User.objects.filter(username=new_sno).exclude(id=instance.user_id).exists():
                        return Response({"error": f"Student Number '{new_sno}' is already in use."}, status=status.HTTP_400_BAD_REQUEST)
                    instance.student_number = new_sno
                    instance.user.username = new_sno

            if 'email' in data:
                instance.user.email = data.get('email', '').strip() or None

            instance.user.save()

            if 'first_name' in data:
                instance.first_name = data.get('first_name', '').strip()
            if 'last_name' in data:
                instance.last_name = data.get('last_name', '').strip()
            if 'registration_number' in data:
                instance.registration_number = data.get('registration_number', '').strip() or None
            if 'programme' in data and data.get('programme'):
                instance.programme_id = data.get('programme')
            if 'current_study_year' in data:
                instance.current_study_year = int(data.get('current_study_year', 1))
            if 'alternative_attendance_track' in data:
                instance.alternative_attendance_track = bool(data.get('alternative_attendance_track'))

            instance.save()

            AuditService.log(
                actor=request.user,
                action_type="STUDENT_UPDATED",
                target_entity="StudentProfile",
                target_id=str(instance.id),
                metadata={"student_number": instance.student_number},
                ip_address=request.META.get('REMOTE_ADDR', '')
            )

        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        sno = instance.student_number
        user = instance.user
        with transaction.atomic():
            instance.delete()
            user.delete()
            AuditService.log(
                actor=request.user,
                action_type="STUDENT_DELETED",
                target_entity="StudentProfile",
                target_id=sno,
                ip_address=request.META.get('REMOTE_ADDR', '')
            )
        return Response({"success": True, "message": f"Student {sno} deleted successfully."}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        instance = self.get_object()
        user = instance.user
        user.is_active = not user.is_active
        user.save(update_fields=['is_active'])

        status_label = "ACTIVATED" if user.is_active else "DEACTIVATED"
        AuditService.log(
            actor=request.user,
            action_type=f"STUDENT_{status_label}",
            target_entity="StudentProfile",
            target_id=str(instance.id),
            metadata={"student_number": instance.student_number, "is_active": user.is_active},
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        return Response({
            "success": True,
            "is_active": user.is_active,
            "message": f"Student {instance.student_number} has been {status_label.lower()}."
        })

    @action(detail=True, methods=['post'], url_path='reset-password')
    def reset_password(self, request, pk=None):
        instance = self.get_object()
        user = instance.user
        user.set_password('student12345')
        user.must_change_password = True
        user.save()

        AuditService.log(
            actor=request.user,
            action_type="STUDENT_PASSWORD_RESET",
            target_entity="StudentProfile",
            target_id=str(instance.id),
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        return Response({
            "success": True,
            "message": f"Password for {instance.student_number} reset to default ('student12345')."
        })


class LecturerViewSet(viewsets.ModelViewSet):
    """Admin management of Lecturer profiles (CRUD + Activate/Deactivate)."""
    queryset = LecturerProfile.objects.select_related('user', 'department').all()
    serializer_class = LecturerProfileSerializer
    permission_classes = [IsDepartmentAdmin]
    filterset_fields = ['department', 'title', 'user__is_active']
    search_fields = ['staff_id', 'first_name', 'last_name']

    def create(self, request, *args, **kwargs):
        data = request.data
        staff_id = data.get('staff_id', '').strip().upper()
        if not staff_id:
            return Response({"error": "Staff ID (e.g. KUSTAFF01) is required."}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=staff_id).exists() or LecturerProfile.objects.filter(staff_id=staff_id).exists():
            return Response({"error": f"A user with Staff ID '{staff_id}' already exists."}, status=status.HTTP_400_BAD_REQUEST)

        department_id = data.get('department')
        if not department_id:
            return Response({"error": "Academic Department is required."}, status=status.HTTP_400_BAD_REQUEST)

        email = data.get('email', '').strip() or None

        with transaction.atomic():
            user = User.objects.create_user(
                username=staff_id,
                password='Staff2026',
                role=User.Role.LECTURER,
                must_change_password=True,
                email=email,
                is_active=True
            )

            profile = LecturerProfile.objects.create(
                user=user,
                staff_id=staff_id,
                first_name=data.get('first_name', '').strip(),
                last_name=data.get('last_name', '').strip(),
                title=data.get('title', 'Mr.').strip(),
                department_id=department_id
            )

            AuditService.log(
                actor=request.user,
                action_type="LECTURER_CREATED",
                target_entity="LecturerProfile",
                target_id=str(profile.id),
                metadata={"staff_id": staff_id},
                ip_address=request.META.get('REMOTE_ADDR', '')
            )

        serializer = self.get_serializer(profile)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        data = request.data

        with transaction.atomic():
            if 'staff_id' in data:
                new_sid = data.get('staff_id', '').strip().upper()
                if new_sid and new_sid != instance.staff_id:
                    if User.objects.filter(username=new_sid).exclude(id=instance.user_id).exists():
                        return Response({"error": f"Staff ID '{new_sid}' is already in use."}, status=status.HTTP_400_BAD_REQUEST)
                    instance.staff_id = new_sid
                    instance.user.username = new_sid

            if 'email' in data:
                instance.user.email = data.get('email', '').strip() or None

            instance.user.save()

            if 'first_name' in data:
                instance.first_name = data.get('first_name', '').strip()
            if 'last_name' in data:
                instance.last_name = data.get('last_name', '').strip()
            if 'title' in data:
                instance.title = data.get('title', 'Mr.').strip()
            if 'department' in data and data.get('department'):
                instance.department_id = data.get('department')

            instance.save()

            AuditService.log(
                actor=request.user,
                action_type="LECTURER_UPDATED",
                target_entity="LecturerProfile",
                target_id=str(instance.id),
                metadata={"staff_id": instance.staff_id},
                ip_address=request.META.get('REMOTE_ADDR', '')
            )

        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        sid = instance.staff_id
        user = instance.user
        with transaction.atomic():
            instance.delete()
            user.delete()
            AuditService.log(
                actor=request.user,
                action_type="LECTURER_DELETED",
                target_entity="LecturerProfile",
                target_id=sid,
                ip_address=request.META.get('REMOTE_ADDR', '')
            )
        return Response({"success": True, "message": f"Lecturer {sid} deleted successfully."}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        instance = self.get_object()
        user = instance.user
        user.is_active = not user.is_active
        user.save(update_fields=['is_active'])

        status_label = "ACTIVATED" if user.is_active else "DEACTIVATED"
        AuditService.log(
            actor=request.user,
            action_type=f"LECTURER_{status_label}",
            target_entity="LecturerProfile",
            target_id=str(instance.id),
            metadata={"staff_id": instance.staff_id, "is_active": user.is_active},
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        return Response({
            "success": True,
            "is_active": user.is_active,
            "message": f"Lecturer {instance.staff_id} has been {status_label.lower()}."
        })

    @action(detail=True, methods=['post'], url_path='reset-password')
    def reset_password(self, request, pk=None):
        instance = self.get_object()
        user = instance.user
        user.set_password('Staff2026')
        user.must_change_password = True
        user.save()

        AuditService.log(
            actor=request.user,
            action_type="LECTURER_PASSWORD_RESET",
            target_entity="LecturerProfile",
            target_id=str(instance.id),
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        return Response({
            "success": True,
            "message": f"Password for {instance.staff_id} reset to default ('Staff2026')."
        })


class UpdateProfilePictureView(views.APIView):
    """Allows Admin (or authenticated user) to upload or change their profile picture."""
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        upload = request.FILES.get('image') or request.FILES.get('file')
        base64_str = request.data.get('image_base64')

        try:
            if upload:
                img = Image.open(upload)
            elif base64_str:
                raw = base64_str.split(',', 1)[1] if ',' in base64_str else base64_str
                img = Image.open(io.BytesIO(base64.b64decode(raw)))
            else:
                return Response({"error": "Please upload an image file."}, status=status.HTTP_400_BAD_REQUEST)

            img = ImageOps.exif_transpose(img).convert('RGB')
            w, h = img.size
            min_dim = min(w, h)
            left = (w - min_dim) // 2
            top = (h - min_dim) // 2
            img = img.crop((left, top, left + min_dim, top + min_dim)).resize((256, 256), Image.Resampling.LANCZOS)

            buf = io.BytesIO()
            img.save(buf, format='JPEG', quality=85, optimize=True)
            data_uri = f"data:image/jpeg;base64,{base64.b64encode(buf.getvalue()).decode('utf-8')}"
        except Exception as exc:
            return Response({"error": f"Invalid image file: {str(exc)}"}, status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        user.profile_picture = data_uri
        user.save(update_fields=['profile_picture', 'updated_at'])

        AuditService.log(
            actor=user,
            action_type="PROFILE_PICTURE_UPDATED",
            target_entity="User",
            target_id=str(user.id),
            ip_address=request.META.get('REMOTE_ADDR', '')
        )

        return Response({
            "success": True,
            "profile_picture": data_uri,
            "message": "Profile picture updated successfully."
        }, status=status.HTTP_200_OK)


class SystemBrandingView(views.APIView):
    """Public GET / Admin POST for the system logo & PWA app icon."""
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsSystemAdmin()]
        return [AllowAny()]

    def _serialize_branding(self, branding):
        version = int(branding.updated_at.timestamp()) if branding.updated_at else 1
        slides = [
            s for s in [branding.login_bg_slide_1, branding.login_bg_slide_2, branding.login_bg_slide_3]
            if s
        ]
        return {
            "institution_name": branding.institution_name,
            "logo_image": branding.logo_image,
            "login_bg_slide_1": branding.login_bg_slide_1,
            "login_bg_slide_2": branding.login_bg_slide_2,
            "login_bg_slide_3": branding.login_bg_slide_3,
            "login_slides": slides,
            "version": version,
        }

    def get(self, request):
        branding, _ = SystemBranding.objects.get_or_create(id=1)
        return Response({
            "success": True,
            "data": self._serialize_branding(branding)
        })

    def post(self, request):
        upload = request.FILES.get('logo') or request.FILES.get('image') or request.FILES.get('file')
        if not upload:
            return Response({"error": "Please select a logo image file (PNG, JPEG, or WebP)."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            img = Image.open(upload).convert('RGBA')
            # Fit cleanly within 512x512 square canvas preserving aspect ratio (ideal for PWA icon + UI logo)
            img.thumbnail((512, 512), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, format='PNG', optimize=True)
            data_uri = f"data:image/png;base64,{base64.b64encode(buf.getvalue()).decode('utf-8')}"
        except Exception as exc:
            return Response({"error": f"Invalid logo image: {str(exc)}"}, status=status.HTTP_400_BAD_REQUEST)

        branding, _ = SystemBranding.objects.get_or_create(id=1)
        branding.logo_image = data_uri
        if request.data.get('institution_name'):
            branding.institution_name = request.data.get('institution_name').strip()
        branding.save()

        AuditService.log(
            actor=request.user,
            action_type="SYSTEM_LOGO_UPDATED",
            target_entity="SystemBranding",
            target_id="1",
            ip_address=request.META.get('REMOTE_ADDR', '')
        )

        return Response({
            "success": True,
            "data": self._serialize_branding(branding),
            "message": "System logo & app icon updated successfully!"
        }, status=status.HTTP_200_OK)


class SystemBrandingSlidesView(views.APIView):
    """Allows System Admin to upload or clear up to 3 Login Page background slide images."""
    permission_classes = [IsSystemAdmin]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        slot = str(request.data.get('slot', '')).strip()
        if slot not in ('1', '2', '3'):
            return Response({"error": "Slide slot must be 1, 2, or 3."}, status=status.HTTP_400_BAD_REQUEST)

        field_name = f"login_bg_slide_{slot}"
        branding, _ = SystemBranding.objects.get_or_create(id=1)

        if str(request.data.get('clear', '')).lower() in ('true', '1', 'yes'):
            setattr(branding, field_name, None)
            branding.save()
            AuditService.log(
                actor=request.user,
                action_type=f"LOGIN_SLIDE_{slot}_CLEARED",
                target_entity="SystemBranding",
                target_id="1",
                ip_address=request.META.get('REMOTE_ADDR', '')
            )
            return Response({
                "success": True,
                "data": SystemBrandingView()._serialize_branding(branding),
                "message": f"Login background Slide {slot} removed."
            })

        upload = request.FILES.get('image') or request.FILES.get('file')
        if not upload:
            return Response({"error": "Please select a background image file."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            img = ImageOps.exif_transpose(Image.open(upload)).convert('RGB')
            img.thumbnail((1600, 1000), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, format='JPEG', quality=82, optimize=True)
            data_uri = f"data:image/jpeg;base64,{base64.b64encode(buf.getvalue()).decode('utf-8')}"
        except Exception as exc:
            return Response({"error": f"Invalid background image: {str(exc)}"}, status=status.HTTP_400_BAD_REQUEST)

        setattr(branding, field_name, data_uri)
        branding.save()

        AuditService.log(
            actor=request.user,
            action_type=f"LOGIN_SLIDE_{slot}_UPDATED",
            target_entity="SystemBranding",
            target_id="1",
            ip_address=request.META.get('REMOTE_ADDR', '')
        )

        return Response({
            "success": True,
            "data": SystemBrandingView()._serialize_branding(branding),
            "message": f"Login background Slide {slot} updated successfully!"
        }, status=status.HTTP_200_OK)


class SystemLogoImageView(views.APIView):
    """Serves raw PNG bytes of the Admin-uploaded system logo for favicon & PWA manifest icons."""
    permission_classes = [AllowAny]

    def get(self, request):
        size = int(request.query_params.get('size', 512))
        size = max(64, min(512, size))
        branding = SystemBranding.objects.filter(id=1).first()
        if not branding or not branding.logo_image:
            return Response({"error": "No custom logo uploaded yet."}, status=status.HTTP_404_NOT_FOUND)

        raw = branding.logo_image.split(',', 1)[1] if ',' in branding.logo_image else branding.logo_image
        logo = Image.open(io.BytesIO(base64.b64decode(raw))).convert('RGBA')

        # Place on square navy canvas for crisp PWA icon rendering
        bg = Image.new('RGBA', (size, size), (11, 37, 69, 255))
        logo.thumbnail((int(size * 0.84), int(size * 0.84)), Image.Resampling.LANCZOS)
        x = (size - logo.width) // 2
        y = (size - logo.height) // 2
        bg.paste(logo, (x, y), logo)
        out = io.BytesIO()
        bg.convert('RGB').save(out, format='PNG')
        resp = HttpResponse(out.getvalue(), content_type='image/png')
        resp['Cache-Control'] = 'public, max-age=300'
        return resp


class DynamicManifestView(views.APIView):
    """Serves a live PWA web manifest pointing to the current Admin-uploaded system logo."""
    permission_classes = [AllowAny]

    def get(self, request):
        branding = SystemBranding.objects.filter(id=1).first()
        version = int(branding.updated_at.timestamp()) if (branding and branding.updated_at) else 1
        origin = request.build_absolute_uri('/').rstrip('/')

        if branding and branding.logo_image:
            icons = [
                {"src": f"{origin}/api/v1/auth/branding/logo.png?size=192&v={version}", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                {"src": f"{origin}/api/v1/auth/branding/logo.png?size=192&v={version}", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
                {"src": f"{origin}/api/v1/auth/branding/logo.png?size=512&v={version}", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                {"src": f"{origin}/api/v1/auth/branding/logo.png?size=512&v={version}", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
            ]
        else:
            icons = [
                {"src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                {"src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            ]

        manifest = {
            "id": "/",
            "name": f"{branding.institution_name if branding else 'Kampala University'} Face Recognition Attendance",
            "short_name": "KU Attendance",
            "start_url": "/",
            "scope": "/",
            "display": "standalone",
            "background_color": "#0B2545",
            "theme_color": "#0B2545",
            "icons": icons,
        }
        return JsonResponse(manifest, content_type='application/manifest+json')
