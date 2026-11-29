from decimal import Decimal

from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from apps.businesses.models import Business, BusinessMembership
from apps.common.permissions import requested_business_id
from apps.common.serializers import BusinessWritableSerializerMixin
from apps.inventory.services import apply_movement
from apps.products.models import Product, ProductCategory


def resolve_business(request, view=None):
    if request is None or not request.user.is_authenticated:
        raise PermissionDenied('Authentication is required.')

    memberships = BusinessMembership.objects.filter(
        user=request.user,
        is_active=True,
        business__is_active=True,
    ).select_related('business').order_by('created_at')

    business_id = requested_business_id(view) if view is not None else None
    if business_id:
        membership = memberships.filter(business_id=business_id).first()
        if membership is None:
            raise PermissionDenied('You do not have access to this business.')
        return membership.business

    members = list(memberships)
    if not members:
        raise PermissionDenied('You do not have access to this business.')
    if len(members) > 1:
        raise serializers.ValidationError({'business': 'Specify a business.'})
    return members[0].business


def ensure_related_business(value, business, label):
    if value.is_deleted or value.business_id != business.id:
        raise serializers.ValidationError(f'{label} must belong to the same business.')
    return value


class ProductCategorySerializer(BusinessWritableSerializerMixin, serializers.ModelSerializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False)

    class Meta:
        model = ProductCategory
        fields = (
            'id',
            'business',
            'parent',
            'name',
            'description',
            'is_active',
            'is_deleted',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'is_deleted', 'created_at', 'updated_at')

    def validate_business(self, value):
        value = super().validate_business(value)
        if not value.is_active:
            raise serializers.ValidationError('This business is not active.')
        return value

    def _business(self, attrs=None):
        attrs = attrs or {}
        business = attrs.get('business')
        if business is None and attrs.get('parent') is not None:
            business = attrs['parent'].business
        if business is None and self.instance is not None:
            business = self.instance.business
        if business is not None:
            return self.validate_business(business)
        return resolve_business(self.context.get('request'), self.context.get('view'))

    def validate_parent(self, value):
        if value is None:
            return value
        self.validate_business(value.business)
        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)
        business = self._business(attrs)
        attrs['business'] = business
        if attrs.get('parent') is not None:
            ensure_related_business(attrs['parent'], business, 'Parent category')
        return attrs


class ProductSerializer(BusinessWritableSerializerMixin, serializers.ModelSerializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False)

    class Meta:
        model = Product
        fields = (
            'id',
            'business',
            'category',
            'name',
            'sku',
            'barcode',
            'description',
            'unit',
            'selling_price',
            'cost_price',
            'stock_quantity',
            'reorder_level',
            'track_inventory',
            'is_active',
            'is_deleted',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'is_deleted', 'created_at', 'updated_at')
        extra_kwargs = {
            'selling_price': {'min_value': Decimal('0')},
            'cost_price': {'min_value': Decimal('0')},
            'stock_quantity': {'min_value': Decimal('0')},
            'reorder_level': {'min_value': Decimal('0')},
        }

    def validate_business(self, value):
        value = super().validate_business(value)
        if not value.is_active:
            raise serializers.ValidationError('This business is not active.')
        return value

    def _business(self, attrs=None):
        attrs = attrs or {}
        business = attrs.get('business')
        if business is None and attrs.get('category') is not None:
            business = attrs['category'].business
        if business is None and self.instance is not None:
            business = self.instance.business
        if business is not None:
            return self.validate_business(business)
        return resolve_business(self.context.get('request'), self.context.get('view'))

    def validate_category(self, value):
        if value is None:
            return value
        if not BusinessMembership.objects.filter(
            business=value.business,
            user=self.context['request'].user,
            is_active=True,
            business__is_active=True,
        ).exists():
            raise serializers.ValidationError('Category is not available in this business.')
        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)
        business = self._business(attrs)
        attrs['business'] = business
        if attrs.get('category') is not None:
            ensure_related_business(attrs['category'], business, 'Category')
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        opening_quantity = validated_data.pop('stock_quantity', Decimal('0'))
        opening_cost = validated_data.get('cost_price', Decimal('0'))
        validated_data['stock_quantity'] = Decimal('0')
        product = super().create(validated_data)

        if opening_quantity > 0:
            request = self.context.get('request')
            user = getattr(request, 'user', None)
            apply_movement(
                product,
                'opening',
                opening_quantity,
                opening_cost,
                business=product.business,
                performed_by=user if user and user.is_authenticated else None,
                reference=f'Opening stock - {product.sku}',
                idempotency_key=f'product-opening-{product.pk}',
                note='Opening stock recorded at product creation.',
            )

        return product
