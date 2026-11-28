from datetime import datetime, time
from decimal import Decimal

from django.utils import timezone as django_timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from apps.businesses.models import Business, BusinessMembership
from apps.common.serializers import BusinessWritableSerializerMixin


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


def decimal_to_string(value):
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, dict):
        return {key: decimal_to_string(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [decimal_to_string(item) for item in value]
    return value


def resolve_report_business(request, business=None):
    if business is not None:
        return business

    user = getattr(request, 'user', None)
    if user is None or not user.is_authenticated:
        raise PermissionDenied('Authentication is required.')

    membership = BusinessMembership.objects.filter(
        user=user,
        is_active=True,
        business__is_active=True,
    ).select_related('business').order_by('created_at').first()
    if membership is None:
        raise PermissionDenied('You do not have access to this business.')
    return membership.business


class ReportQuerySerializer(BusinessWritableSerializerMixin, serializers.Serializer):
    business = serializers.PrimaryKeyRelatedField(queryset=Business.objects.all(), required=False)
    date_from = serializers.CharField(required=False, allow_blank=True)
    date_to = serializers.CharField(required=False, allow_blank=True)

    def validate_business(self, value):
        value = super().validate_business(value)
        if not value.is_active:
            raise serializers.ValidationError('This business is not active.')
        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)
        raw_from = attrs.pop('date_from', None)
        raw_to = attrs.pop('date_to', None)
        if raw_from:
            attrs['date_from'] = parse_iso_datetime(raw_from, 'date_from')
        if raw_to:
            attrs['date_to'] = parse_iso_datetime(raw_to, 'date_to', end_of_day=True)
        if (
            'date_from' in attrs
            and 'date_to' in attrs
            and attrs['date_from'] > attrs['date_to']
        ):
            raise serializers.ValidationError({'date_to': 'date_to must be on or after date_from.'})
        return attrs
