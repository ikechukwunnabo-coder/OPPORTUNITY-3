import pytest

from apps.businesses.models import (
    Business,
    BusinessMembership,
    BusinessSettings,
    SubscriptionPlan,
    SubscriptionRecord,
)


@pytest.mark.django_db
def test_business_register_creates_related_records(auth_client, user):
    plan, _ = SubscriptionPlan.objects.get_or_create(
        code='starter', defaults={'name': 'Starter Plan'}
    )
    response = auth_client.post(
        '/api/businesses/register/',
        {
            'name': 'My New Shop',
            'slug': 'my-new-shop',
            'currency': 'USD',
            'timezone': 'Africa/Lagos',
        },
        format='json',
    )
    assert response.status_code == 201
    assert response.data['slug'] == 'my-new-shop'
    business = Business.objects.get(id=response.data['id'])
    assert business.owner_id == user.id
    assert business.currency == 'USD'
    assert business.timezone == 'Africa/Lagos'
    assert BusinessMembership.objects.filter(
        business=business, user=user, role='owner', is_active=True
    ).exists()
    assert BusinessSettings.objects.filter(business=business).exists()
    record = SubscriptionRecord.objects.get(business=business)
    assert record.plan_id == plan.id
    assert record.status == 'trial'
    assert record.expires_at is not None
    assert record.expires_at > record.starts_at


@pytest.mark.django_db
def test_business_me_get_and_patch(auth_client, business):
    response = auth_client.get('/api/businesses/me/')
    assert response.status_code == 200
    assert response.data['id'] == str(business.id)
    assert response.data['slug'] == business.slug

    response = auth_client.patch(
        '/api/businesses/me/',
        {'name': 'Renamed Shop', 'currency': 'USD'},
        format='json',
    )
    assert response.status_code == 200
    business.refresh_from_db()
    assert business.name == 'Renamed Shop'
    assert business.currency == 'USD'


@pytest.mark.django_db
def test_business_settings_get_and_patch(auth_client, business):
    response = auth_client.get('/api/businesses/settings/')
    assert response.status_code == 200
    assert response.data['invoice_prefix'] == 'INV'

    response = auth_client.patch(
        '/api/businesses/settings/',
        {
            'tax_enabled': True,
            'tax_rate': '7.50',
            'invoice_prefix': 'BILL',
            'currency': 'USD',
            'brand_primary_color': '#1E5A88',
            'brand_accent_color': '#E2B45A',
        },
        format='json',
    )
    assert response.status_code == 200
    settings = BusinessSettings.objects.get(business=business)
    assert settings.tax_enabled is True
    assert str(settings.tax_rate) == '7.50'
    assert settings.invoice_prefix == 'BILL'
    assert settings.brand_primary_color == '#1E5A88'
    assert settings.brand_accent_color == '#E2B45A'
    assert response.data['brand_primary_color'] == '#1E5A88'
    assert response.data['brand_accent_color'] == '#E2B45A'
    business.refresh_from_db()
    assert business.currency == 'USD'


@pytest.mark.django_db
def test_business_settings_validates_brand_colors(auth_client, business):
    invalid_format = auth_client.patch(
        '/api/businesses/settings/',
        {'brand_primary_color': 'navy'},
        format='json',
    )
    assert invalid_format.status_code == 400

    low_contrast = auth_client.patch(
        '/api/businesses/settings/',
        {'brand_primary_color': '#777777', 'brand_accent_color': '#888888'},
        format='json',
    )
    assert low_contrast.status_code == 400

    settings = BusinessSettings.objects.get(business=business)
    assert settings.brand_primary_color == '#142B4A'
    assert settings.brand_accent_color == '#C9A45C'


@pytest.mark.django_db
def test_cross_business_settings_denied(other_auth_client, business, other_business):
    url = f'/api/businesses/settings/?business={business.id}'
    assert other_auth_client.get(url).status_code == 403
    response = other_auth_client.patch(
        url,
        {'invoice_prefix': 'HACK'},
        format='json',
    )
    assert response.status_code == 403
    settings = BusinessSettings.objects.get(business=business)
    assert settings.invoice_prefix == 'INV'
    assert BusinessSettings.objects.get(business=other_business).invoice_prefix == 'INV'


@pytest.mark.django_db
def test_subscription_plans_list(auth_client):
    SubscriptionPlan.objects.create(code='free', name='Free Plan')
    SubscriptionPlan.objects.create(code='hidden', name='Hidden', is_active=False)
    response = auth_client.get('/api/businesses/subscription-plans/')
    assert response.status_code == 200
    codes = [plan['code'] for plan in response.data]
    assert 'free' in codes
    assert 'hidden' not in codes
    assert {'starter', 'growth', 'pro'}.issubset(set(codes))
