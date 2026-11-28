from decimal import Decimal

import pytest
from rest_framework import status

from apps.customers.models import Customer
from apps.inventory.services import apply_movement
from apps.sales.models import Sale


def money(value):
    return Decimal(str(value))


@pytest.fixture
def customer(business):
    return Customer.objects.create(
        business=business,
        name='Ada Customer',
        phone='+2348010000002',
        credit_limit='100000.00',
    )


class TestCustomersApi:
    def test_customer_crud_and_search(self, auth_client, business):
        created = auth_client.post(
            '/api/customers/customers/',
            {
                'name': 'Ada Fabrics Customer',
                'phone': '+2348030000001',
                'email': 'ada@example.com',
                'address': 'Lagos',
                'credit_limit': '50000.00',
            },
            format='json',
        )

        assert created.status_code == status.HTTP_201_CREATED
        data = created.data
        assert str(data['business']) == str(business.id)
        assert data['name'] == 'Ada Fabrics Customer'
        assert money(data['credit_limit']) == Decimal('50000.00')
        customer_id = data['id']

        search = auth_client.get('/api/customers/customers/?search=Ada')
        assert search.status_code == status.HTTP_200_OK
        assert len(search.data['results']) == 1
        assert search.data['results'][0]['id'] == customer_id

        detail = auth_client.get(f'/api/customers/customers/{customer_id}/')
        assert detail.status_code == status.HTTP_200_OK
        assert detail.data['email'] == 'ada@example.com'

        updated = auth_client.patch(
            f'/api/customers/customers/{customer_id}/',
            {'credit_limit': '75000.00', 'is_active': False},
            format='json',
        )
        assert updated.status_code == status.HTTP_200_OK
        assert money(updated.data['credit_limit']) == Decimal('75000.00')
        assert updated.data['is_active'] is False

        deleted = auth_client.delete(f'/api/customers/customers/{customer_id}/')
        assert deleted.status_code == status.HTTP_204_NO_CONTENT
        assert auth_client.get(f'/api/customers/customers/{customer_id}/').status_code == status.HTTP_404_NOT_FOUND
        assert Customer.objects.get(id=customer_id).is_deleted is True

    def test_balance_and_history_with_repayment(self, auth_client, customer, product, business, user):
        apply_movement(
            product,
            'opening',
            '10',
            '5000.00',
            business=business,
            performed_by=user,
            idempotency_key='customer-history-opening',
        )
        sale_response = auth_client.post(
            '/api/sales/sales/',
            {
                'customer': str(customer.id),
                'items': [{'product': str(product.id), 'quantity': '2', 'unit_price': '8500.00'}],
            },
            format='json',
        )
        assert sale_response.status_code == status.HTTP_201_CREATED
        assert money(sale_response.data['balance_amount']) == Decimal('17000.00')

        repayment = auth_client.post(
            f'/api/customers/customers/{customer.id}/repayments/',
            {'amount': '2000.00', 'method': 'cash', 'reference': 'CUST-REPAY-1'},
            format='json',
        )

        assert repayment.status_code == status.HTTP_201_CREATED
        assert repayment.data['payment_type'] == 'customer_credit_repayment'
        assert money(repayment.data['amount']) == Decimal('2000.00')

        balance = auth_client.get(f'/api/customers/customers/{customer.id}/balance/')
        assert balance.status_code == status.HTTP_200_OK
        assert money(balance.data['balance']) == Decimal('15000.00')
        assert money(balance.data['balance_amount']) == Decimal('15000.00')
        assert money(balance.data['credit_limit']) == Decimal('100000.00')

        history = auth_client.get(f'/api/customers/customers/{customer.id}/history/')
        assert history.status_code == status.HTTP_200_OK
        assert len(history.data['sales']) == 1
        assert len(history.data['payments']) == 1
        assert history.data['sales'][0]['reference'] == sale_response.data['reference']
        assert money(history.data['payments'][0]['amount']) == Decimal('2000.00')
        assert Sale.objects.count() == 1

    def test_cross_business_denial(self, auth_client, other_auth_client, customer, business):
        created = auth_client.post(
            '/api/customers/customers/',
            {'name': 'Private Customer', 'phone': '+2348090000001'},
            format='json',
        )
        assert created.status_code == status.HTTP_201_CREATED
        customer_id = created.data['id']

        assert (
            other_auth_client.get(f'/api/customers/customers/{customer_id}/').status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert (
            other_auth_client.get(f'/api/customers/customers/{customer_id}/history/').status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert (
            other_auth_client.get(f'/api/customers/customers/{customer_id}/balance/').status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert (
            other_auth_client.post(
                f'/api/customers/customers/{customer_id}/repayments/',
                {'amount': '1000.00'},
                format='json',
            ).status_code
            == status.HTTP_404_NOT_FOUND
        )
        other_list = other_auth_client.get('/api/customers/customers/?search=Private')
        assert other_list.status_code == status.HTTP_200_OK
        assert other_list.data['results'] == []

        foreign_payload = {
            'name': 'Foreign Customer',
            'phone': '+2348090000002',
            'business': str(business.id),
        }
        assert (
            other_auth_client.post('/api/customers/customers/', foreign_payload, format='json').status_code
            == status.HTTP_403_FORBIDDEN
        )
