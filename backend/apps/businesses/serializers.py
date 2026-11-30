from django.utils.text import slugify
from rest_framework import serializers

from apps.businesses.models import Business, BusinessSettings, SubscriptionPlan
from apps.common.services import (
    DEFAULT_BRAND_ACCENT,
    DEFAULT_BRAND_PRIMARY,
    normalize_hex_color,
    validate_brand_colors as validate_brand_color_pair,
)


class BusinessSerializer(serializers.ModelSerializer):
    class Meta:
        model = Business
        fields = (
            'id',
            'name',
            'slug',
            'business_type',
            'registration_number',
            'email',
            'phone',
            'address',
            'currency',
            'timezone',
            'is_active',
        )
        read_only_fields = ('id', 'is_active')
        extra_kwargs = {
            'slug': {'required': False, 'allow_blank': True},
            'business_type': {'required': False, 'allow_blank': True},
            'registration_number': {'required': False, 'allow_blank': True},
            'email': {'required': False, 'allow_blank': True},
            'phone': {'required': False, 'allow_blank': True},
            'address': {'required': False, 'allow_blank': True},
            'currency': {'required': False},
            'timezone': {'required': False},
        }

    def validate(self, attrs):
        if self.instance is not None and 'slug' in attrs and not attrs['slug']:
            attrs.pop('slug')
        if self.instance is None and not attrs.get('slug') and attrs.get('name'):
            base = slugify(attrs['name'])[:170] or 'business'
            candidate = base
            suffix = 1
            while Business.objects.filter(slug=candidate).exists():
                candidate = f'{base}-{suffix}'
                suffix += 1
            attrs['slug'] = candidate
        if attrs.get('currency'):
            attrs['currency'] = attrs['currency'].strip().upper()
        return attrs


class BusinessSettingsSerializer(serializers.ModelSerializer):
    currency = serializers.CharField(max_length=3, required=False)
    timezone = serializers.CharField(max_length=64, required=False)

    class Meta:
        model = BusinessSettings
        fields = (
            'id',
            'business',
            'low_stock_threshold',
            'tax_enabled',
            'tax_rate',
            'receipt_footer',
            'invoice_prefix',
            'brand_primary_color',
            'brand_accent_color',
            'currency',
            'timezone',
        )
        read_only_fields = ('id', 'business')

    def validate_currency(self, value):
        return value.strip().upper()

    def validate_brand_primary_color(self, value):
        normalized = normalize_hex_color(value)
        if normalized is None:
            raise serializers.ValidationError('Enter a hex color such as #142B4A.')
        return normalized

    def validate_brand_accent_color(self, value):
        normalized = normalize_hex_color(value)
        if normalized is None:
            raise serializers.ValidationError('Enter a hex color such as #C9A45C.')
        return normalized

    def validate(self, attrs):
        primary = attrs.get(
            'brand_primary_color',
            getattr(self.instance, 'brand_primary_color', DEFAULT_BRAND_PRIMARY),
        )
        accent = attrs.get(
            'brand_accent_color',
            getattr(self.instance, 'brand_accent_color', DEFAULT_BRAND_ACCENT),
        )
        if validate_brand_color_pair(primary, accent) is None:
            raise serializers.ValidationError(
                'Choose readable colors with a clear difference between primary and accent.'
            )
        return attrs

    def update(self, instance, validated_data):
        currency = validated_data.pop('currency', None)
        timezone_value = validated_data.pop('timezone', None)
        settings = super().update(instance, validated_data)
        business = settings.business
        updated_fields = []
        if currency:
            business.currency = currency
            updated_fields.append('currency')
        if timezone_value:
            business.timezone = timezone_value
            updated_fields.append('timezone')
        if updated_fields:
            updated_fields.append('updated_at')
            business.save(update_fields=updated_fields)
        return settings

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['currency'] = instance.business.currency
        data['timezone'] = instance.business.timezone
        return data


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionPlan
        fields = (
            'id',
            'code',
            'name',
            'description',
            'monthly_price',
            'annual_price',
            'currency',
            'max_users',
            'max_products',
            'features',
            'is_active',
        )
