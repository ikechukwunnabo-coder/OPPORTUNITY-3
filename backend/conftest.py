import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.businesses.models import Business, BusinessMembership, BusinessSettings
from apps.products.models import Product


@pytest.fixture
def user(db):
    return User.objects.create_user(
        email='owner@example.com',
        username='owner',
        password='TestPass123!',
    )


@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        email='other@example.com',
        username='other',
        password='TestPass123!',
    )


@pytest.fixture
def business(user):
    item = Business.objects.create(
        owner=user,
        name='Ada Fabrics',
        slug='ada-fabrics',
        business_type='Fashion and textiles',
    )
    BusinessMembership.objects.create(business=item, user=user, role='owner')
    BusinessSettings.objects.create(business=item)
    return item


@pytest.fixture
def other_business(other_user):
    item = Business.objects.create(
        owner=other_user,
        name='Other Trading',
        slug='other-trading',
        business_type='General retail',
    )
    BusinessMembership.objects.create(business=item, user=other_user, role='owner')
    BusinessSettings.objects.create(business=item)
    return item


@pytest.fixture
def product(business):
    return Product.objects.create(
        business=business,
        name='Ankara wax print',
        sku='FAB-ANK-001',
        selling_price='8500.00',
        cost_price='5000.00',
        stock_quantity='0.000',
        reorder_level='10.000',
    )


@pytest.fixture
def auth_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    client.user = user
    return client


@pytest.fixture
def other_auth_client(other_user):
    client = APIClient()
    client.force_authenticate(user=other_user)
    client.user = other_user
    return client
