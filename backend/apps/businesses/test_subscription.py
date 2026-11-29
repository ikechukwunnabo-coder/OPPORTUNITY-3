from datetime import timedelta

import pytest
from django.utils import timezone

from apps.businesses.models import SubscriptionPlan, SubscriptionRecord


PRODUCTS_URL = '/api/products/products/'
SALES_URL = '/api/sales/sales/'


@pytest.mark.django_db
def test_starter_growth_and_pro_plans_are_seeded():
    codes = set(SubscriptionPlan.objects.values_list('code', flat=True))
    assert {'starter', 'growth', 'pro'}.issubset(codes)


@pytest.mark.django_db
def test_expired_trial_denies_business_api_but_keeps_recovery_endpoints(auth_client, business):
    SubscriptionRecord.objects.filter(business=business).update(
        expires_at=timezone.now() - timedelta(days=1)
    )

    products = auth_client.get(PRODUCTS_URL)
    assert products.status_code == 403
    assert products.data['error']['code'] == 'subscription_inactive'
    assert 'subscription' in products.data['error']['message'].lower()

    assert auth_client.get('/api/auth/me/').status_code == 200
    assert auth_client.get('/api/businesses/me/').status_code == 200
    assert auth_client.get('/api/businesses/settings/').status_code == 200
    assert auth_client.get('/api/businesses/subscription-plans/').status_code == 200

    status = auth_client.get('/api/businesses/subscription/status/')
    assert status.status_code == 200
    assert status.data['is_active'] is False
    assert status.data['status'] == 'trial'


@pytest.mark.django_db
@pytest.mark.parametrize('status_value', ['cancelled', 'past_due'])
def test_inactive_subscription_statuses_are_denied(auth_client, business, status_value):
    SubscriptionRecord.objects.filter(business=business).update(status=status_value)
    response = auth_client.get(SALES_URL)
    assert response.status_code == 403
    assert response.data['error']['code'] == 'subscription_inactive'


@pytest.mark.django_db
def test_active_plan_allows_business_api_access(auth_client, business):
    SubscriptionRecord.objects.filter(business=business).update(status='active')
    assert auth_client.get(PRODUCTS_URL).status_code == 200
    assert auth_client.get('/api/reports/dashboard/').status_code == 200


@pytest.mark.django_db
def test_subscription_status_reports_active_trial(auth_client, business):
    response = auth_client.get('/api/businesses/subscription/status/')
    assert response.status_code == 200
    assert response.data['has_subscription'] is True
    assert response.data['is_active'] is True
    assert response.data['plan']['code'] == 'starter'
    assert response.data['expires_at'] is not None
    assert response.data['days_remaining'] > 0


@pytest.mark.django_db
def test_expired_trial_denies_explicit_business_parameter(auth_client, business):
    SubscriptionRecord.objects.filter(business=business).update(
        expires_at=timezone.now() - timedelta(seconds=1)
    )
    response = auth_client.get(f'{PRODUCTS_URL}?business={business.id}')
    assert response.status_code == 403
    assert response.data['error']['code'] == 'subscription_inactive'
