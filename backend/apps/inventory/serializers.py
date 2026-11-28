from decimal import Decimal

from rest_framework import serializers

from apps.businesses.models import Business, BusinessMembership
from apps.common.permissions import requested_business_id
from apps.common.serializers import BusinessWritableSerializerMixin
from apps.inventory.models import InventoryAdjustment, InventoryMovement
from apps.products.models import Product
from apps.products.serializers import ensure_related_business, resolve_business


MOVEMENT_FIELDS = (
    'id',
    'business',
    'product',
    'movement_type',
    'quantity',
    'unit_cost',
    'reference',
    'idempotency_key',
    'sale',
    'purchase',
    'adjustment',
    'movement_date',
    'performed_by',
    'note',
    'created_at',
    'updated_at',
)


def product_is_accessible(product, request, view=None):
    if request is None or not request.user.is_authenticated or product.is_deleted:
        return False

    if not BusinessMembership.objects.filter(
        business_id=product.business_id,
        user=request.user,
        is_active=True,
        business__is_active=True,
    ).exists():
        return False

    business_id = requested_business_id(view) if view is not None else None
    return not business_id or str(product.business_id) == str(business_id)


class InventoryMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryMovement
        fields = MOVEMENT_FIELDS
        read_only_fields = MOVEMENT_FIELDS


class InventoryAdjustmentSerializer(BusinessWritableSerializerMixin, serializers.ModelSerializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False)

    class Meta:
        model = InventoryAdjustment
        fields = (
            'id',
            'business',
            'product',
            'adjustment_type',
            'quantity_delta',
            'reason',
            'status',
            'applied_at',
            'performed_by',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'status', 'applied_at', 'performed_by', 'created_at', 'updated_at')

    def validate_business(self, value):
        value = super().validate_business(value)
        if not value.is_active:
            raise serializers.ValidationError('This business is not active.')
        return value

    def _business(self, attrs=None):
        attrs = attrs or {}
        business = attrs.get('business')
        if business is None and attrs.get('product') is not None:
            business = attrs['product'].business
        if business is None and self.instance is not None:
            business = self.instance.business
        if business is not None:
            return self.validate_business(business)
        return resolve_business(self.context.get('request'), self.context.get('view'))

    def validate_product(self, value):
        if not product_is_accessible(value, self.context.get('request'), self.context.get('view')):
            raise serializers.ValidationError('Product was not found.')
        return value

    def validate_quantity_delta(self, value):
        if value == Decimal('0'):
            raise serializers.ValidationError('Quantity delta cannot be zero.')
        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)
        business = self._business(attrs)
        attrs['business'] = business
        product = attrs.get('product') or getattr(self.instance, 'product', None)
        if product is not None:
            ensure_related_business(product, business, 'Product')
        return attrs


class OpeningStockSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    quantity = serializers.DecimalField(
        max_digits=14,
        decimal_places=3,
        min_value=Decimal('0.001'),
    )
    unit_cost = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        min_value=Decimal('0'),
        required=False,
        default=Decimal('0.00'),
    )
    note = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_product(self, value):
        if not product_is_accessible(value, self.context.get('request'), self.context.get('view')):
            raise serializers.ValidationError('Product was not found.')
        return value
