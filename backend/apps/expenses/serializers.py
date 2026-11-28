from datetime import datetime, time
from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone as django_timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from apps.businesses.models import Business, BusinessMembership
from apps.common.permissions import requested_business_id
from apps.common.serializers import BusinessWritableSerializerMixin
from apps.expenses.models import Expense, ExpenseCategory


def parse_iso_datetime(value, field_name, end_of_day=False):
    if not isinstance(value, str) or not value.strip():
        raise serializers.ValidationError({field_name: 'Must be an ISO date string.'})
    text = value.strip()
    parsed = parse_datetime(text)
    if parsed is None:
        parsed_date = parse_date(text)
        if parsed_date is None:
            raise serializers.ValidationError({field_name: 'Must be an ISO date string.'})
        parsed = datetime.combine(parsed_date, time.max if end_of_day else time.min)
    if django_timezone.is_naive(parsed):
        parsed = django_timezone.make_aware(parsed, django_timezone.get_default_timezone())
    return parsed


def scoped_datetime_bounds(query_params):
    bounds = {}
    raw_from = query_params.get('date_from')
    raw_to = query_params.get('date_to')
    if raw_from:
        bounds['date_from'] = parse_iso_datetime(raw_from, 'date_from')
    if raw_to:
        bounds['date_to'] = parse_iso_datetime(raw_to, 'date_to', end_of_day=True)
    if (
        'date_from' in bounds
        and 'date_to' in bounds
        and bounds['date_from'] > bounds['date_to']
    ):
        raise serializers.ValidationError({'date_to': 'date_to must be on or after date_from.'})
    return bounds


def resolve_business(request, view=None, business_id=None):
    user = getattr(request, 'user', None)
    if user is None or not user.is_authenticated:
        raise PermissionDenied('Authentication is required.')

    memberships = BusinessMembership.objects.filter(
        user=user,
        is_active=True,
        business__is_active=True,
    ).select_related('business').order_by('created_at')

    candidate = business_id
    if candidate is None and view is not None:
        candidate = requested_business_id(view)
    if candidate is not None and str(candidate):
        try:
            membership = memberships.filter(business_id=str(candidate)).first()
        except (ValueError, TypeError, DjangoValidationError):
            raise PermissionDenied('You do not have access to this business.')
        if membership is None:
            raise PermissionDenied('You do not have access to this business.')
        return membership.business

    membership = memberships.first()
    if membership is None:
        raise PermissionDenied('You do not have access to this business.')
    return membership.business


class BusinessWritableModelSerializer(BusinessWritableSerializerMixin, serializers.ModelSerializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False)

    def validate_business(self, value):
        value = super().validate_business(value)
        if not value.is_active:
            raise serializers.ValidationError('This business is not active.')
        return value

    def resolve_business_for_write(self, attrs):
        business = attrs.get('business')
        if business is None and self.instance is not None:
            business = self.instance.business
        if business is not None:
            return self.validate_business(business)
        return resolve_business(self.context.get('request'), self.context.get('view'))

    def validate(self, attrs):
        attrs = super().validate(attrs)
        business = self.resolve_business_for_write(attrs)
        if self.instance is not None and self.instance.business_id != business.id:
            raise serializers.ValidationError({'business': 'Business cannot be changed.'})
        attrs['business'] = business
        return attrs


class ExpenseCategorySerializer(BusinessWritableModelSerializer):
    class Meta:
        model = ExpenseCategory
        fields = (
            'id',
            'business',
            'name',
            'description',
            'is_deleted',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'is_deleted', 'created_at', 'updated_at')

    def validate(self, attrs):
        attrs = super().validate(attrs)
        name = attrs.get('name', getattr(self.instance, 'name', None))
        if name:
            existing = ExpenseCategory.objects.filter(
                business=attrs['business'],
                name=name,
                is_deleted=False,
            )
            if self.instance is not None:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.exists():
                raise serializers.ValidationError(
                    {'name': 'A category with this name already exists.'}
                )
        return attrs


class ExpenseSerializer(BusinessWritableModelSerializer):
    amount = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        min_value=Decimal('0.01'),
        coerce_to_string=True,
    )
    expense_date = serializers.DateTimeField(required=False, default=django_timezone.now)

    class Meta:
        model = Expense
        fields = (
            'id',
            'business',
            'category',
            'description',
            'amount',
            'currency',
            'expense_date',
            'payment_method',
            'reference',
            'recorded_by',
            'is_deleted',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'recorded_by',
            'is_deleted',
            'created_at',
            'updated_at',
        )
        extra_kwargs = {
            'currency': {'required': False},
            'payment_method': {'required': False},
            'reference': {'required': False, 'allow_blank': True},
        }

    def validate(self, attrs):
        attrs = super().validate(attrs)
        category = attrs.get('category')
        if category is not None:
            if category.is_deleted or category.business_id != attrs['business'].id:
                raise serializers.ValidationError(
                    {'category': 'Category is not available in this business.'}
                )
        return attrs
