from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.businesses.models import Business, BusinessMembership
from apps.common.serializers import BusinessWritableSerializerMixin
from apps.suppliers.models import Supplier


def candidate_business(request):
    data = getattr(request, 'data', None)
    if data is not None and hasattr(data, 'get'):
        value = data.get('business')
        if value:
            return value
    params = getattr(request, 'query_params', None)
    if params is not None and hasattr(params, 'get'):
        return params.get('business')
    return None


def resolved_business(request, instance=None):
    user = getattr(request, 'user', None)
    if user is None or not user.is_authenticated:
        raise serializers.ValidationError({'business': 'Authentication is required.'})

    candidate = candidate_business(request)
    if instance is not None:
        if candidate and str(candidate) != str(instance.business_id):
            raise serializers.ValidationError({'business': 'This record belongs to another business.'})
        if not BusinessMembership.objects.filter(
            business=instance.business,
            user=user,
            is_active=True,
        ).exists():
            raise serializers.ValidationError({'business': 'You do not have access to this business.'})
        return instance.business

    memberships = BusinessMembership.objects.filter(user=user, is_active=True).select_related('business')
    if candidate:
        try:
            memberships = memberships.filter(business_id=str(candidate))
        except (ValueError, TypeError, DjangoValidationError):
            raise serializers.ValidationError({'business': 'Invalid business.'})

    membership = memberships.first()
    if membership is None:
        raise serializers.ValidationError({'business': 'You do not have access to this business.'})
    return membership.business


class SupplierSerializer(BusinessWritableSerializerMixin, serializers.ModelSerializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False)

    class Meta:
        model = Supplier
        fields = (
            'id',
            'business',
            'name',
            'contact_name',
            'phone',
            'email',
            'address',
            'payment_terms',
            'is_active',
            'is_deleted',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'is_deleted', 'created_at', 'updated_at')

    def validate_phone(self, value):
        business = resolved_business(self.context.get('request'), self.instance)
        existing = Supplier.objects.filter(business=business, phone=value, is_deleted=False)
        if self.instance is not None:
            existing = existing.exclude(pk=self.instance.pk)
        if existing.exists():
            raise serializers.ValidationError('A supplier with this phone already exists.')
        return value
