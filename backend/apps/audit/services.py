from .models import AuditEvent

class AuditService:
    @classmethod
    def log(cls, actor=None, action_type="GENERIC", target_entity="UNKNOWN", target_id=None, metadata=None, ip_address=None):
        """Creates an immutable security audit event."""
        try:
            return AuditEvent.objects.create(
                actor=actor,
                action_type=action_type,
                target_entity=target_entity,
                target_id=str(target_id) if target_id else None,
                metadata=metadata or {},
                ip_address=ip_address
            )
        except Exception:
            # Audit logging failure must never crash core transaction
            return None
