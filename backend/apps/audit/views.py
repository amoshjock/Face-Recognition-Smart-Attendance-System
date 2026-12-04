from rest_framework import serializers, viewsets, permissions
from .models import AuditEvent
from apps.accounts.permissions import IsPrivacyOrAuditReviewer

class AuditEventSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source='actor.username', read_only=True)
    actor_role = serializers.CharField(source='actor.role', read_only=True)

    class Meta:
        model = AuditEvent
        fields = [
            'id', 'actor', 'actor_username', 'actor_role', 'action_type',
            'target_entity', 'target_id', 'metadata', 'ip_address', 'timestamp'
        ]
        read_only_fields = fields


class AuditEventViewSet(viewsets.ReadOnlyModelViewSet):
    """Immutable audit trail viewable by System Admins & Privacy Reviewers."""
    queryset = AuditEvent.objects.select_related('actor').all()
    serializer_class = AuditEventSerializer
    permission_classes = [IsPrivacyOrAuditReviewer]
    filterset_fields = ['action_type', 'target_entity']
    search_fields = ['target_id', 'ip_address', 'actor__username']
