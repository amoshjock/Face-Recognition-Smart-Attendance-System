from rest_framework import serializers
from .models import FaceTemplate

class BiometricConsentSerializer(serializers.Serializer):
    agreed_to_terms = serializers.BooleanField(required=True)
    understand_data_use = serializers.BooleanField(required=True)

    def validate(self, attrs):
        if not attrs.get('agreed_to_terms') or not attrs.get('understand_data_use'):
            raise serializers.ValidationError("Consent must be explicitly affirmed before biometric enrollment.")
        return attrs


class BiometricEnrolSerializer(serializers.Serializer):
    image_base64 = serializers.CharField(required=True, write_only=True)


class BiometricStatusSerializer(serializers.ModelSerializer):
    student_number = serializers.CharField(source='student.student_number', read_only=True)
    enrolled = serializers.SerializerMethodField()

    class Meta:
        model = FaceTemplate
        fields = ['id', 'student_number', 'model_name', 'model_version', 'quality_score', 'consent_timestamp', 'enrolled']
        read_only_fields = ['id', 'student_number', 'model_name', 'model_version', 'quality_score', 'consent_timestamp', 'enrolled']

    def get_enrolled(self, obj):
        return True
