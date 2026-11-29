from django.db.models import Q
from django.utils import timezone

from apps.businesses.models import SubscriptionRecord

ACTIVE_SUBSCRIPTION_STATUSES = ('trial', 'active')


def active_subscription_for(business_ids):
    now = timezone.now()
    return (
        SubscriptionRecord.objects.filter(
            business_id__in=business_ids,
            status__in=ACTIVE_SUBSCRIPTION_STATUSES,
        )
        .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
        .select_related('plan')
        .order_by('-starts_at')
        .first()
    )


def business_is_entitled(business_ids):
    return active_subscription_for(business_ids) is not None
