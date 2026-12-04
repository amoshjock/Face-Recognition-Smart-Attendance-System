import uuid
from django.db import models

class AuditEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_actions')
    action_type = models.CharField(max_length=60, db_index=True)
    target_entity = models.CharField(max_length=60, db_index=True)
    target_id = models.CharField(max_length=100, blank=True, null=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.CharField(max_length=60, blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'ku_audit_events'
        ordering = ['-timestamp']

    def __str__(self):
        actor_name = self.actor.username if self.actor else "SYSTEM"
        return f"[{self.timestamp:%Y-%m-%d %H:%M:%S}] {actor_name} -> {self.action_type} on {self.target_entity}"
