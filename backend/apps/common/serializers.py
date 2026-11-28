from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from apps.businesses.models import BusinessMembership


class BusinessWritableSerializerMixin:
    def to_internal_value(self, data):
        attrs = super().to_internal_value(data)
        if attrs.get('business') is None:
            if hasattr(self, '_business'):
                attrs['business'] = self._business(attrs)
            elif hasattr(self, 'resolve_business_for_write'):
                attrs['business'] = self.resolve_business_for_write(attrs)
            else:
                attrs['business'] = self.resolve_business_for_write(attrs)
        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if data.get('business') is not None:
            data['business'] = str(data['business'])
        return data

    def resolve_business_for_write(self, attrs=None):
        request = self.context.get('request')
        if request is None or not request.user.is_authenticated:
            raise PermissionDenied('Authentication is required.')

        memberships = BusinessMembership.objects.filter(
            user=request.user,
            is_active=True,
            business__is_active=True,
        )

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
                raise PermissionDenied('You do not have access to this business.')

        membership = memberships.order_by('created_at').first()
        if membership is None:
            raise PermissionDenied('You do not have access to this business.')
        return membership.business

    def validate_business(self, value):
        if value is None:
            return value

        request = self.context.get('request')
        if request is None or not request.user.is_authenticated:
            raise PermissionDenied('Authentication is required.')

        if not BusinessMembership.objects.filter(
            business=value,
            user=request.user,
            is_active=True,
            business__is_active=True,
        ).exists():
            raise PermissionDenied('You do not have access to this business.')

        return value
