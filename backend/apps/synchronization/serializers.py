import re

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.businesses.models import Business, BusinessMembership
from apps.common.serializers import BusinessWritableSerializerMixin
from apps.synchronization.models import SyncOperation

UUID_PATTERN = re.compile(
    r'[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}',
    re.IGNORECASE,
)


class NormalizedUUIDField(serializers.UUIDField):
    def to_internal_value(self, data):
        if isinstance(data, str):
            match = UUID_PATTERN.search(data)
            if match:
                data = match.group(0)
        return super().to_internal_value(data)


def resolved_business(request):
    user = getattr(request, 'user', None)
    if user is None or not user.is_authenticated:
        raise serializers.ValidationError({'business': 'Authentication is required.'})

    memberships = BusinessMembership.objects.filter(user=user, is_active=True).select_related('business')
    candidate = None
    data = getattr(request, 'data', None)
    if data is not None and hasattr(data, 'get'):
        candidate = data.get('business')
    if not candidate:
        params = getattr(request, 'query_params', None)
        if params is not None and hasattr(params, 'get'):
            candidate = params.get('business')
    if candidate:
        try:
            memberships = memberships.filter(business_id=str(candidate))
        except (ValueError, TypeError, DjangoValidationError):
            raise serializers.ValidationError({'business': 'Invalid business.'})

    membership = memberships.first()
    if membership is None:
        raise serializers.ValidationError({'business': 'You do not have access to this business.'})
    return membership.business


class SyncOperationSerializer(BusinessWritableSerializerMixin, serializers.ModelSerializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False, allow_null=True)
    entity_id = NormalizedUUIDField()
    idempotency_key = serializers.CharField(max_length=100)
    payload = serializers.JSONField(required=False, default=dict)
    status = serializers.ChoiceField(choices=SyncOperation.STATUS_CHOICES, required=False)
    attempts = serializers.IntegerField(read_only=True)
    last_error = serializers.CharField(required=False, allow_blank=True, default='')
    synced_at = serializers.DateTimeField(required=False, allow_null=True)

    class Meta:
        model = SyncOperation
        fields = (
            'id',
            'business',
            'entity_type',
            'entity_id',
            'operation',
            'idempotency_key',
            'payload',
            'status',
            'attempts',
            'last_error',
            'queued_at',
            'synced_at',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'queued_at', 'created_at', 'updated_at')

    def validate_idempotency_key(self, value):
        if self.instance is None:
            return value
        existing = SyncOperation.objects.filter(idempotency_key=value).exclude(pk=self.instance.pk)
        if existing.exists():
            raise serializers.ValidationError('A sync operation with this key already exists.')
        return value
