from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.businesses.models import Business, BusinessMembership
from apps.common.serializers import BusinessWritableSerializerMixin
from apps.customers.models import Customer
from apps.sales.models import Payment, Sale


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


class CustomerSerializer(BusinessWritableSerializerMixin, serializers.ModelSerializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False)
    credit_limit = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
        coerce_to_string=True,
    )

    class Meta:
        model = Customer
        fields = (
            'id',
            'business',
            'name',
            'phone',
            'email',
            'address',
            'credit_limit',
            'is_active',
            'is_deleted',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'is_deleted', 'created_at', 'updated_at')

    def validate_phone(self, value):
        business = resolved_business(self.context.get('request'))
        existing = Customer.objects.filter(business=business, phone=value, is_deleted=False)
        if self.instance is not None:
            existing = existing.exclude(pk=self.instance.pk)
        if existing.exists():
            raise serializers.ValidationError('A customer with this phone already exists.')
        return value


class RepaymentSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    direction = serializers.ChoiceField(choices=Payment.DIRECTION_CHOICES, required=False)
    method = serializers.ChoiceField(choices=Payment.METHOD_CHOICES, required=False, default='cash')
    payment_date = serializers.DateTimeField(required=False, allow_null=True)
    reference = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    currency = serializers.CharField(max_length=3, required=False, default='NGN')

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value


class CustomerSaleSerializer(serializers.ModelSerializer):
    total_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    paid_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)

    class Meta:
        model = Sale
        fields = ('id', 'reference', 'sale_date', 'status', 'total_amount', 'paid_amount')


class CustomerPaymentSerializer(serializers.ModelSerializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)

    class Meta:
        model = Payment
        fields = (
            'id',
            'business',
            'sale',
            'customer',
            'payment_type',
            'direction',
            'method',
            'amount',
            'currency',
            'reference',
            'idempotency_key',
            'payment_date',
            'recorded_by',
        )
