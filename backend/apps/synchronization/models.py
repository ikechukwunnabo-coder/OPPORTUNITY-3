from django.db import models

from apps.common.models import TimeStampedModel, UUIDModel


class SyncOperation(TimeStampedModel, UUIDModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='sync_operations',
    )
    ENTITY_TYPE_CHOICES = [
        ('product', 'Product'),
        ('customer', 'Customer'),
        ('supplier', 'Supplier'),
        ('sale', 'Sale'),
        ('expense', 'Expense'),
        ('purchase', 'Purchase'),
        ('inventory', 'Inventory'),
    ]
    entity_type = models.CharField(max_length=30, choices=ENTITY_TYPE_CHOICES)
    entity_id = models.UUIDField()
    operation = models.CharField(max_length=20, choices=[('create', 'Create'), ('update', 'Update'), ('delete', 'Delete')])
    idempotency_key = models.CharField(max_length=100, unique=True)
    payload = models.JSONField(default=dict, blank=True)
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('synced', 'Synced'),
        ('failed', 'Failed'),
        ('conflict', 'Conflict'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True)
    attempts = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True)
    queued_at = models.DateTimeField(auto_now_add=True, db_index=True)
    synced_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-queued_at']
        indexes = [
            models.Index(fields=['status', 'queued_at']),
            models.Index(fields=['business', 'status']),
        ]

    def __str__(self):
        return f'{self.operation} {self.entity_type}'
