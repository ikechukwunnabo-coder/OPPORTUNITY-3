import uuid
from datetime import timedelta

from django.conf import settings as django_settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.businesses.models import (
    Business,
    BusinessMembership,
    BusinessSettings,
    SubscriptionPlan,
    SubscriptionRecord,
)
from apps.businesses.services import active_subscription_for
from apps.common.exceptions import require_fields
from apps.common.permissions import CanManageBusiness, IsBusinessMember, requested_business_id
from apps.common.services import log_action

from .serializers import (
    BusinessSerializer,
    BusinessSettingsSerializer,
    SubscriptionPlanSerializer,
)


class BusinessScopedView(APIView):
    permission_classes = [IsAuthenticated, IsBusinessMember, CanManageBusiness]

    def check_permissions(self, request):
        business_id = requested_business_id(self)
        if business_id:
            try:
                uuid.UUID(str(business_id))
            except (TypeError, ValueError, AttributeError):
                raise ValidationError({'business': 'Invalid business identifier.'})
        super().check_permissions(request)


def scoped_business(request, view):
    business_id = requested_business_id(view)
    memberships = BusinessMembership.objects.filter(
        user=request.user,
        is_active=True,
        business__is_active=True,
    )
    if business_id:
        business = get_object_or_404(Business, id=business_id, is_active=True)
        if not memberships.filter(business=business).exists():
            raise PermissionDenied('You are not a member of this business.')
        return business

    businesses = list(
        Business.objects.filter(
            id__in=memberships.values_list('business', flat=True),
            is_active=True,
        ).distinct()
    )
    if not businesses:
        raise NotFound('No active business membership was found.')
    if len(businesses) > 1:
        raise ValidationError(
            {'business': 'Specify a business using the business query parameter.'}
        )
    return businesses[0]


class BusinessRegisterView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        require_fields(request.data, ('name',))
        serializer = BusinessSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        settings_payload = request.data.get('settings')
        if isinstance(settings_payload, dict):
            settings_payload = dict(settings_payload)
        else:
            settings_payload = request.data
        settings_serializer = BusinessSettingsSerializer(
            data=settings_payload, partial=True
        )
        settings_serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            business = serializer.save(owner=request.user)
            BusinessMembership.objects.create(
                business=business,
                user=request.user,
                role='owner',
            )
            settings = BusinessSettings.objects.create(business=business)
            settings_serializer.instance = settings
            settings_serializer.save()
            plan = SubscriptionPlan.objects.filter(code='starter', is_active=True).first()
            if plan is None:
                plan = SubscriptionPlan.objects.filter(is_active=True).order_by(
                    'created_at', 'code'
                ).first()
            if plan is not None:
                SubscriptionRecord.objects.create(
                    business=business,
                    plan=plan,
                    status='trial',
                    starts_at=timezone.now(),
                    expires_at=timezone.now()
                    + timedelta(days=django_settings.SUBSCRIPTION_TRIAL_DAYS),
                )

        log_action(
            business,
            request.user,
            'business.created',
            'business',
            business.id,
            {
                'name': business.name,
                'slug': business.slug,
                'currency': business.currency,
                'timezone': business.timezone,
            },
            request,
        )
        return Response(
            {
                'id': str(business.id),
                'slug': business.slug,
                'name': business.name,
                'currency': business.currency,
                'timezone': business.timezone,
            },
            status=status.HTTP_201_CREATED,
        )


class BusinessMeView(BusinessScopedView):
    def get(self, request):
        business = scoped_business(request, self)
        return Response(BusinessSerializer(business).data)

    def patch(self, request):
        business = scoped_business(request, self)
        serializer = BusinessSerializer(business, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        business = serializer.save()
        log_action(
            business,
            request.user,
            'business.updated',
            'business',
            business.id,
            serializer.validated_data,
            request,
        )
        return Response(BusinessSerializer(business).data)


class BusinessSettingsView(BusinessScopedView):
    def get(self, request):
        business = scoped_business(request, self)
        settings = get_object_or_404(BusinessSettings, business=business)
        return Response(BusinessSettingsSerializer(settings).data)

    def patch(self, request):
        business = scoped_business(request, self)
        settings = get_object_or_404(BusinessSettings, business=business)
        serializer = BusinessSettingsSerializer(
            settings, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        settings = serializer.save()
        log_action(
            business,
            request.user,
            'business_settings.updated',
            'business_settings',
            settings.id,
            serializer.validated_data,
            request,
        )
        return Response(BusinessSettingsSerializer(settings).data)


class SubscriptionPlanListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        plans = SubscriptionPlan.objects.filter(is_active=True).order_by(
            'created_at', 'code'
        )
        return Response(SubscriptionPlanSerializer(plans, many=True).data)


class SubscriptionStatusView(BusinessScopedView):
    def get(self, request):
        business = scoped_business(request, self)
        record = SubscriptionRecord.objects.filter(business=business).select_related(
            'plan'
        ).order_by('-starts_at').first()
        active = active_subscription_for([business.id])
        if record is None:
            return Response(
                {
                    'business': str(business.id),
                    'has_subscription': False,
                    'plan': None,
                    'status': 'none',
                    'starts_at': None,
                    'expires_at': None,
                    'is_active': False,
                    'days_remaining': 0,
                }
            )
        plan = record.plan
        expires_at = record.expires_at
        days_remaining = 0
        if expires_at is not None:
            days_remaining = max(0, (expires_at - timezone.now()).days)
        return Response(
            {
                'business': str(business.id),
                'has_subscription': True,
                'plan': {
                    'id': str(plan.id),
                    'code': plan.code,
                    'name': plan.name,
                    'description': plan.description,
                    'monthly_price': str(plan.monthly_price),
                    'annual_price': str(plan.annual_price),
                    'currency': plan.currency,
                    'max_users': plan.max_users,
                    'max_products': plan.max_products,
                    'features': plan.features,
                },
                'status': record.status,
                'starts_at': record.starts_at.isoformat(),
                'expires_at': expires_at.isoformat() if expires_at else None,
                'is_active': active is not None and active.id == record.id,
                'days_remaining': days_remaining,
            }
        )
