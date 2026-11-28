from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.businesses.models import BusinessMembership
from apps.products.models import Product
from apps.purchases.models import Purchase, PurchaseItem
from apps.sales.models import Payment
from apps.suppliers.models import Supplier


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


class PurchaseItemInputSerializer(serializers.Serializer):
    product = serializers.UUIDField(required=False)
    product_id = serializers.UUIDField(required=False, write_only=True)
    quantity = serializers.DecimalField(max_digits=14, decimal_places=3)
    unit_cost = serializers.DecimalField(max_digits=14, decimal_places=2)

    def validate(self, attrs):
        product_id = attrs.pop('product_id', None)
        product = attrs.get('product') or product_id
        if product is None:
            raise serializers.ValidationError({'product': 'This field is required.'})
        business = resolved_business(self.context.get('request'))
        if not Product.objects.filter(id=product, business=business, is_deleted=False).exists():
            raise serializers.ValidationError({'product': 'Product is not available in this business.'})
        attrs['product'] = str(product)
        if attrs['quantity'] <= 0:
            raise serializers.ValidationError({'quantity': 'Quantity must be greater than zero.'})
        if attrs['unit_cost'] < 0:
            raise serializers.ValidationError({'unit_cost': 'Unit cost cannot be negative.'})
        return attrs


class PurchasePaymentInputSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    method = serializers.ChoiceField(choices=Payment.METHOD_CHOICES, required=False, default='cash')
    payment_date = serializers.DateTimeField(required=False, allow_null=True)
    reference = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    currency = serializers.CharField(max_length=3, required=False, default='NGN')

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value


class PurchaseCreateSerializer(serializers.Serializer):
    supplier = serializers.UUIDField(required=False, allow_null=True)
    purchase_date = serializers.DateTimeField(required=False, allow_null=True)
    items = PurchaseItemInputSerializer(many=True)
    payments = PurchasePaymentInputSerializer(many=True, required=False)
    tax_amount = serializers.DecimalField(max_digits=14, decimal_places=2, required=False, default='0')
    currency = serializers.CharField(max_length=3, required=False, default='NGN')
    notes = serializers.CharField(required=False, allow_blank=True, default='')
    reference = serializers.CharField(max_length=40, required=False, allow_blank=True, default='')

    def validate_supplier(self, value):
        if value is None:
            return None
        business = resolved_business(self.context.get('request'))
        if not Supplier.objects.filter(id=value, business=business, is_deleted=False).exists():
            raise serializers.ValidationError('Supplier is not available in this business.')
        return str(value)

    def validate_tax_amount(self, value):
        amount = Decimal(str(value))
        if amount < 0:
            raise serializers.ValidationError('Tax amount cannot be negative.')
        return amount

    def validate_reference(self, value):
        if not value:
            return value
        business = resolved_business(self.context.get('request'))
        if Purchase.objects.filter(business=business, reference=value).exists():
            raise serializers.ValidationError('A purchase with this reference already exists.')
        return value


class SupplierPaymentSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    method = serializers.ChoiceField(choices=Payment.METHOD_CHOICES, required=False, default='cash')
    payment_date = serializers.DateTimeField(required=False, allow_null=True)
    reference = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    currency = serializers.CharField(max_length=3, required=False)

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value


class VoidSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, default='')


class PurchaseItemSerializer(serializers.ModelSerializer):
    quantity = serializers.DecimalField(max_digits=14, decimal_places=3, read_only=True, coerce_to_string=True)
    unit_cost = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    line_total = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)

    class Meta:
        model = PurchaseItem
        fields = ('id', 'product', 'product_name', 'quantity', 'unit_cost', 'line_total')


class PurchasePaymentRecordSerializer(serializers.ModelSerializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)

    class Meta:
        model = Payment
        fields = (
            'id',
            'business',
            'purchase',
            'supplier',
            'payment_type',
            'direction',
            'method',
            'amount',
            'currency',
            'reference',
            'idempotency_key',
            'payment_date',
            'recorded_by',
            'created_at',
            'updated_at',
        )


class PurchaseSerializer(serializers.ModelSerializer):
    subtotal_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    tax_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    total_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    amount_paid = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    balance_amount = serializers.SerializerMethodField()
    items = PurchaseItemSerializer(many=True, read_only=True)
    payments = PurchasePaymentRecordSerializer(many=True, read_only=True)

    class Meta:
        model = Purchase
        fields = (
            'id',
            'business',
            'supplier',
            'reference',
            'purchase_date',
            'status',
            'currency',
            'subtotal_amount',
            'tax_amount',
            'total_amount',
            'amount_paid',
            'balance_amount',
            'notes',
            'created_by',
            'voided_at',
            'void_reason',
            'items',
            'payments',
            'created_at',
            'updated_at',
        )

    def get_balance_amount(self, obj):
        return str(Decimal(obj.balance_amount).quantize(Decimal('0.01')))
