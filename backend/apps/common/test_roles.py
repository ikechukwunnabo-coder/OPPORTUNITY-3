import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.businesses.models import BusinessMembership


@pytest.fixture
def role_clients(business):
    clients = {}
    for role in ('viewer', 'cashier', 'accountant', 'admin'):
        member = User.objects.create_user(
            email=f'{role}@example.com',
            username=role,
            password='TestPass123!',
        )
        BusinessMembership.objects.create(business=business, user=member, role=role)
        client = APIClient()
        client.force_authenticate(user=member)
        client.user = member
        clients[role] = client
    return clients


@pytest.fixture
def stocked_product(product):
    product.stock_quantity = '10.000'
    product.save(update_fields=['stock_quantity', 'updated_at'])
    return product


def product_payload(business):
    return {
        'business': str(business.id),
        'name': 'Role test product',
        'sku': 'ROLE-TEST-001',
        'selling_price': '100.00',
    }


def sale_payload(product):
    return {
        'business': str(product.business_id),
        'items': [{'product': str(product.id), 'quantity': '1', 'unit_price': '100.00'}],
    }


@pytest.mark.django_db
def test_viewer_can_read_but_cannot_mutate(role_clients, business, stocked_product):
    viewer = role_clients['viewer']

    assert viewer.get('/api/products/products/').status_code == 200
    assert viewer.get('/api/reports/dashboard/').status_code == 200
    assert viewer.post('/api/products/products/', product_payload(business), format='json').status_code == 403
    assert viewer.post('/api/sales/sales/', sale_payload(stocked_product), format='json').status_code == 403
    assert viewer.post(
        '/api/expenses/expenses/',
        {'business': str(business.id), 'description': 'Test', 'amount': '10.00'},
        format='json',
    ).status_code == 403
    assert viewer.patch(
        '/api/businesses/settings/', {'invoice_prefix': 'HACK'}, format='json'
    ).status_code == 403
    assert viewer.get('/api/reports/sales-export/').status_code == 403


@pytest.mark.django_db
def test_cashier_can_record_sales_but_not_manage_settings(role_clients, stocked_product, business):
    cashier = role_clients['cashier']

    assert cashier.post('/api/sales/sales/', sale_payload(stocked_product), format='json').status_code == 201
    assert cashier.post('/api/products/products/', product_payload(business), format='json').status_code == 403
    assert cashier.patch(
        '/api/businesses/settings/', {'invoice_prefix': 'HACK'}, format='json'
    ).status_code == 403
    assert cashier.get('/api/reports/sales-export/').status_code == 403


@pytest.mark.django_db
def test_accountant_can_export_and_record_expenses_but_not_settings(role_clients, business):
    accountant = role_clients['accountant']

    response = accountant.post(
        '/api/expenses/expenses/',
        {'business': str(business.id), 'description': 'Stationery', 'amount': '10.00'},
        format='json',
    )
    assert response.status_code == 201
    assert accountant.get('/api/reports/sales-export/').status_code == 200
    assert accountant.patch(
        '/api/businesses/settings/', {'invoice_prefix': 'HACK'}, format='json'
    ).status_code == 403


@pytest.mark.django_db
def test_admin_can_mutate_and_export(role_clients, business, stocked_product):
    admin = role_clients['admin']

    assert admin.post('/api/products/products/', product_payload(business), format='json').status_code == 201
    assert admin.post('/api/sales/sales/', sale_payload(stocked_product), format='json').status_code == 201
    assert admin.patch(
        '/api/businesses/settings/', {'invoice_prefix': 'BILL'}, format='json'
    ).status_code == 200
    assert admin.get('/api/reports/sales-export/').status_code == 200


@pytest.mark.django_db
def test_role_claim_in_request_body_is_ignored(role_clients, business):
    payload = product_payload(business)
    payload['role'] = 'admin'

    response = role_clients['viewer'].post('/api/products/products/', payload, format='json')

    assert response.status_code == 403


@pytest.mark.django_db
def test_inactive_member_cannot_mutate(role_clients, business):
    membership = BusinessMembership.objects.get(user=role_clients['admin'].user, business=business)
    membership.is_active = False
    membership.save(update_fields=['is_active'])

    response = role_clients['admin'].post(
        '/api/products/products/', product_payload(business), format='json'
    )

    assert response.status_code == 403
