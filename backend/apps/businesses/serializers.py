from django.utils.text import slugify
from rest_framework import serializers

from apps.businesses.models import Business, BusinessSettings, SubscriptionPlan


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
            'currency',
            'timezone',
        )
        read_only_fields = ('id', 'business')

    def validate_currency(self, value):
        return value.strip().upper()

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
