import uuid
from django.db import models

class FaceTemplate(models.Model):
    """
    Cryptographically isolated biometric template storage.
    Raw camera images are NEVER stored. The 512-D feature vector
    is encrypted at rest using AES-256-GCM envelope encryption.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.OneToOneField(
        'accounts.StudentProfile',
        on_delete=models.CASCADE,
        related_name='face_template'
    )
    # AES-256-GCM encrypted payload, IV and Auth Tag
    encrypted_embedding = models.BinaryField(help_text="AES-256-GCM ciphertext of 512-D float32 vector")
    iv_nonce = models.BinaryField(help_text="12-byte cryptographic nonce")
    auth_tag = models.BinaryField(help_text="16-byte GCM authentication tag")

    model_name = models.CharField(max_length=60, default="ArcFace_MobileNet")
    model_version = models.CharField(max_length=20, default="v1.0.0")
    quality_score = models.FloatField(default=0.0)
    enrolled_face_image = models.TextField(
        blank=True,
        null=True,
        help_text="Compressed base64 JPEG thumbnail of the student's enrolled face"
    )

    # Statutory consent documentation under Uganda DPPA 2019
    consent_timestamp = models.DateTimeField(auto_now_add=True)
    consent_ip_address = models.CharField(max_length=60, blank=True, null=True)
    consent_user_agent = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ku_face_templates'
        verbose_name = 'Face Template'
        verbose_name_plural = 'Face Templates'

    def __str__(self):
        return f"BiometricTemplate for {self.student.student_number} (Model: {self.model_name})"
