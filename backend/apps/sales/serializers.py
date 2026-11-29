from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.businesses.models import BusinessMembership
from apps.customers.models import Customer
from apps.products.models import Product
from apps.purchases.models import Purchase
from apps.sales.models import Payment, Sale, SaleItem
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


class SaleItemInputSerializer(serializers.Serializer):
    product = serializers.UUIDField(required=False)
    product_id = serializers.UUIDField(required=False, write_only=True)
    quantity = serializers.DecimalField(max_digits=14, decimal_places=3)
    unit_price = serializers.DecimalField(max_digits=14, decimal_places=2, required=False)
    discount_amount = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
        default='0',
    )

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
        return attrs


class SalePaymentInputSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    method = serializers.ChoiceField(choices=Payment.METHOD_CHOICES, required=False, default='cash')
    payment_date = serializers.DateTimeField(required=False, allow_null=True)
    reference = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    currency = serializers.CharField(max_length=3, required=False, default='NGN')


class SaleCreateSerializer(serializers.Serializer):
    customer = serializers.UUIDField(required=False, allow_null=True)
    sale_date = serializers.DateTimeField(required=False, allow_null=True)
    items = SaleItemInputSerializer(many=True)
    payments = SalePaymentInputSerializer(many=True, required=False)
    discount_amount = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        required=False,
        default='0',
    )
    tax_amount = serializers.DecimalField(max_digits=14, decimal_places=2, required=False, default='0')
    currency = serializers.CharField(max_length=3, required=False, default='NGN')
    notes = serializers.CharField(required=False, allow_blank=True, default='')
    reference = serializers.CharField(max_length=40, required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')

    def validate_discount_amount(self, value):
        if Decimal(str(value)) < 0:
            raise serializers.ValidationError('Discount cannot be negative.')
        return value

    def validate_tax_amount(self, value):
        if Decimal(str(value)) < 0:
            raise serializers.ValidationError('Tax cannot be negative.')
        return value

    def validate_customer(self, value):
        if value is None:
            return None
        business = resolved_business(self.context.get('request'))
        if not Customer.objects.filter(id=value, business=business, is_deleted=False).exists():
            raise serializers.ValidationError('Customer is not available in this business.')
        return str(value)


class PaymentCreateSerializer(serializers.Serializer):
    payment_type = serializers.ChoiceField(choices=Payment.PAYMENT_TYPE_CHOICES)
    amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    direction = serializers.ChoiceField(choices=Payment.DIRECTION_CHOICES, required=False)
    method = serializers.ChoiceField(choices=Payment.METHOD_CHOICES, required=False, default='cash')
    payment_date = serializers.DateTimeField(required=False, allow_null=True)
    sale = serializers.UUIDField(required=False, allow_null=True)
    purchase = serializers.UUIDField(required=False, allow_null=True)
    customer = serializers.UUIDField(required=False, allow_null=True)
    supplier = serializers.UUIDField(required=False, allow_null=True)
    reference = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    currency = serializers.CharField(max_length=3, required=False, default='NGN')

    def validate(self, attrs):
        business = resolved_business(self.context.get('request'))
        relations = (
            ('sale', Sale),
            ('purchase', Purchase),
            ('customer', Customer),
            ('supplier', Supplier),
        )
        for field, model in relations:
            value = attrs.get(field)
            if value and not model.objects.filter(id=value, business=business).exists():
                raise serializers.ValidationError({field: 'This record is not available in this business.'})
        if attrs['amount'] <= 0:
            raise serializers.ValidationError({'amount': 'Amount must be greater than zero.'})
        from apps.sales.services import PAYMENT_DIRECTIONS

        expected_direction = PAYMENT_DIRECTIONS.get(attrs['payment_type'])
        if expected_direction and attrs.get('direction') and attrs['direction'] != expected_direction:
            raise serializers.ValidationError(
                {'direction': f'Direction must be {expected_direction} for {attrs["payment_type"]}.'}
            )
        attrs['direction'] = expected_direction
        return attrs


class VoidSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, default='')


class SaleReturnItemInputSerializer(serializers.Serializer):
    sale_item_id = serializers.UUIDField()
    quantity = serializers.DecimalField(max_digits=14, decimal_places=3)

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('Quantity must be greater than zero.')
        return value


class SaleReturnSerializer(serializers.Serializer):
    items = SaleReturnItemInputSerializer(many=True)
    reason = serializers.CharField(required=False, allow_blank=True, default='')
    refund_method = serializers.ChoiceField(choices=Payment.METHOD_CHOICES, required=False, default='cash')
    payment_date = serializers.DateTimeField(required=False, allow_null=True)
    reference = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(max_length=80, required=False, allow_blank=True, default='')


class SaleItemSerializer(serializers.ModelSerializer):
    quantity = serializers.DecimalField(max_digits=14, decimal_places=3, read_only=True, coerce_to_string=True)
    returned_quantity = serializers.DecimalField(max_digits=14, decimal_places=3, read_only=True, coerce_to_string=True)
    unit_price = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    unit_cost = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    discount_amount = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        read_only=True,
        coerce_to_string=True,
    )
    line_total = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)

    class Meta:
        model = SaleItem
        fields = (
            'id',
            'product',
            'product_name',
            'quantity',
            'returned_quantity',
            'unit_price',
            'unit_cost',
            'discount_amount',
            'line_total',
        )


class PaymentSerializer(serializers.ModelSerializer):
    amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)

    class Meta:
        model = Payment
        fields = (
            'id',
            'business',
            'sale',
            'purchase',
            'customer',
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
        read_only_fields = (
            'business',
            'sale',
            'purchase',
            'customer',
            'supplier',
            'recorded_by',
        )


class SaleSerializer(serializers.ModelSerializer):
    subtotal_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    discount_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    tax_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    total_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    paid_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, coerce_to_string=True)
    balance_amount = serializers.SerializerMethodField()
    items = SaleItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Sale
        fields = (
            'id',
            'business',
            'customer',
            'reference',
            'idempotency_key',
            'sale_date',
            'status',
            'currency',
            'subtotal_amount',
            'discount_amount',
            'tax_amount',
            'total_amount',
            'paid_amount',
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
        read_only_fields = (
            'business',
            'customer',
            'created_by',
        )

    def get_balance_amount(self, obj):
        return str(Decimal(obj.balance_amount).quantize(Decimal('0.01')))
