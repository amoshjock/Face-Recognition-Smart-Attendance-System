from rest_framework import views, status, permissions
from rest_framework.response import Response
from django.db import transaction
from django.utils import timezone
from apps.accounts.models import StudentProfile
from apps.audit.services import AuditService
from .models import FaceTemplate
from .serializers import BiometricConsentSerializer, BiometricEnrolSerializer, BiometricStatusSerializer
from .services import BiometricInferenceService, BiometricCryptoService

class BiometricConsentView(views.APIView):
    """
    Records statutory biometric consent in compliance with the
    Uganda Data Protection and Privacy Act, 2019.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({"error": "Only registered students can record biometric consent."}, status=status.HTTP_403_FORBIDDEN)

        serializer = BiometricConsentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        return Response({
            "success": True,
            "message": "Statutory biometric consent recorded. You may proceed to camera capture.",
            "timestamp": timezone.now().isoformat()
        }, status=status.HTTP_200_OK)


class BiometricEnrolView(views.APIView):
    """
    Server-side facial enrollment pipeline:
    1. Base64 frame extraction
    2. Image quality & liveness validation
    3. ArcFace 512-D embedding extraction
    4. AES-256-GCM envelope encryption
    5. Persistence & Profile update
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({"error": "Only registered students can enroll biometric templates."}, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile
        serializer = BiometricEnrolSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        base64_img = serializer.validated_data['image_base64']

        try:
            image = BiometricInferenceService.decode_image_base64(base64_img)
        except Exception as e:
            return Response({"error": f"Invalid image format: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)

        # Quality check
        valid_quality, reason, quality_score = BiometricInferenceService.assess_image_quality(image)
        if not valid_quality:
            return Response({
                "error": reason,
                "code": "IMAGE_QUALITY_FAILURE",
                "quality_score": quality_score
            }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        # Liveness check
        valid_liveness, liveness_reason = BiometricInferenceService.verify_passive_liveness(image)
        if not valid_liveness:
            return Response({
                "error": liveness_reason,
                "code": "LIVENESS_CHECK_FAILURE"
            }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        # Generate 512-D embedding
        vector = BiometricInferenceService.extract_face_embedding(image)

        # Compress and store enrolled face thumbnail in DB for admin & PDF verification
        face_thumbnail_b64 = BiometricInferenceService.compress_face_thumbnail(image)

        # Encrypt vector with AES-256-GCM
        ciphertext, iv_nonce, auth_tag = BiometricCryptoService.encrypt_vector(vector)

        client_ip = request.META.get('REMOTE_ADDR', '')
        user_agent = request.META.get('HTTP_USER_AGENT', '')

        with transaction.atomic():
            template, created = FaceTemplate.objects.update_or_create(
                student=student,
                defaults={
                    'encrypted_embedding': ciphertext,
                    'iv_nonce': iv_nonce,
                    'auth_tag': auth_tag,
                    'model_name': 'ArcFace_MobileNet',
                    'model_version': 'v1.0.0',
                    'quality_score': quality_score,
                    'enrolled_face_image': face_thumbnail_b64,
                    'consent_ip_address': client_ip,
                    'consent_user_agent': user_agent,
                }
            )

            student.is_biometric_enrolled = True
            student.save(update_fields=['is_biometric_enrolled', 'updated_at'])

            AuditService.log(
                actor=user,
                action_type="BIOMETRIC_ENROLMENT",
                target_entity="FaceTemplate",
                target_id=str(template.id),
                metadata={"quality_score": quality_score, "is_reenrolment": not created},
                ip_address=client_ip
            )

        return Response({
            "success": True,
            "message": "Facial biometric enrolled and encrypted successfully.",
            "data": {
                "enrolled": True,
                "quality_score": quality_score,
                "model": "ArcFace_MobileNet v1.0.0"
            }
        }, status=status.HTTP_201_CREATED)


class BiometricStatusView(views.APIView):
    """Returns safe enrollment status without exposing biometric secrets."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({"error": "No student profile found."}, status=status.HTTP_400_BAD_REQUEST)

        student = user.student_profile
        try:
            template = student.face_template
            serializer = BiometricStatusSerializer(template)
            return Response({"success": True, "data": serializer.data})
        except FaceTemplate.DoesNotExist:
            return Response({
                "success": True,
                "data": {
                    "student_number": student.student_number,
                    "enrolled": False,
                    "alternative_attendance_track": student.alternative_attendance_track
                }
            })
