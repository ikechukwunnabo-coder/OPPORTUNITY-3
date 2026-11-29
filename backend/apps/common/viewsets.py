from rest_framework.views import APIView

from apps.businesses.services import business_is_entitled
from apps.common.exceptions import SubscriptionInactive
from apps.common.permissions import active_memberships, requested_business_id


def ensure_active_subscription(request, view):
    user = getattr(request, 'user', None)
    if not user or not user.is_authenticated:
        return

    business_id = requested_business_id(view)
    memberships = active_memberships(user)
    if business_id:
        memberships = memberships.filter(business_id=business_id)
    business_ids = list(memberships.values_list('business_id', flat=True))
    if not business_ids:
        return

    if not business_is_entitled(business_ids):
        raise SubscriptionInactive()


class SubscriptionEntitlementMixin:
    def check_permissions(self, request):
        super().check_permissions(request)
        ensure_active_subscription(request, self)


class SubscriptionEntitlementAPIView(SubscriptionEntitlementMixin, APIView):
    pass


class BusinessScopedViewSetMixin(SubscriptionEntitlementMixin):
    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if not user or not user.is_authenticated:
            return queryset.none()

        business_id = requested_business_id(self)
        if business_id:
            return queryset.filter(business_id=business_id).distinct()

        return queryset.filter(
            business__memberships__user=user,
            business__memberships__is_active=True,
        ).distinct()
