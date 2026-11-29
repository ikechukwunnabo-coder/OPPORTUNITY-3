from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError

from apps.customers.models import Customer
from apps.inventory.services import apply_movement
from apps.sales.models import Payment, Sale
from apps.sales.services import record_payment
from apps.suppliers.models import Supplier


def money(value):
    return Decimal(str(value))


@pytest.fixture
def customer(business):
    return Customer.objects.create(
        business=business,
        name='Ada Customer',
        phone='+2348010000001',
        credit_limit='100000.00',
    )


@pytest.fixture
def stocked_product(product, business, user):
    apply_movement(
        product,
        'opening',
        '50',
        '5000.00',
        business=business,
        performed_by=user,
        idempotency_key='opening-stock-test',
    )
    product.refresh_from_db()
    return product


@pytest.fixture
def sale_payload(stocked_product, customer):
    return {
        'customer': str(customer.id),
        'items': [
            {
                'product': str(stocked_product.id),
                'quantity': '2',
                'unit_price': '8500.00',
            }
        ],
        'discount_amount': '0',
        'tax_amount': '0',
        'currency': 'NGN',
        'notes': 'Two wax prints',
    }


class TestSalesApi:
    def test_full_paid_sale(self, auth_client, sale_payload, stocked_product):
        payload = dict(sale_payload)
        payload['payments'] = [{'amount': '17000.00', 'method': 'cash', 'reference': 'PAY-1'}]

        response = auth_client.post('/api/sales/sales/', payload, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        data = response.data
        assert data['status'] == 'completed'
        assert money(data['subtotal_amount']) == Decimal('17000.00')
        assert money(data['total_amount']) == Decimal('17000.00')
        assert money(data['paid_amount']) == Decimal('17000.00')
        assert money(data['balance_amount']) == Decimal('0.00')
        assert len(data['items']) == 1
        assert len(data['payments']) == 1
        stocked_product.refresh_from_db()
        assert money(stocked_product.stock_quantity) == Decimal('48.000')
        assert Sale.objects.count() == 1
        assert Payment.objects.count() == 1

    def test_credit_sale(self, auth_client, sale_payload):
        response = auth_client.post('/api/sales/sales/', sale_payload, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        data = response.data
        assert money(data['paid_amount']) == Decimal('0.00')
        assert money(data['balance_amount']) == Decimal('17000.00')
        assert data['payments'] == []

    def test_partial_payment_and_balance(self, auth_client, sale_payload, customer):
        payload = dict(sale_payload)
        payload['payments'] = [{'amount': '5000.00', 'method': 'cash'}]
        created = auth_client.post('/api/sales/sales/', payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale_id = created.data['id']

        payment = auth_client.post(
            '/api/sales/payments/',
            {
                'payment_type': 'sale_payment',
                'amount': '2000.00',
                'sale': str(sale_id),
                'customer': str(customer.id),
                'method': 'bank_transfer',
                'reference': 'PARTIAL-2',
            },
            format='json',
        )

        assert payment.status_code == status.HTTP_201_CREATED
        assert payment.data['payment_type'] == 'sale_payment'
        assert money(payment.data['amount']) == Decimal('2000.00')
        sale_response = auth_client.get(f'/api/sales/sales/{sale_id}/')
        assert money(sale_response.data['paid_amount']) == Decimal('7000.00')
        assert money(sale_response.data['balance_amount']) == Decimal('10000.00')
        assert Sale.objects.get(id=sale_id).paid_amount == Decimal('7000.00')

    def test_void_sale_restores_stock(self, auth_client, sale_payload, stocked_product):
        created = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale_id = created.data['id']
        stocked_product.refresh_from_db()
        assert money(stocked_product.stock_quantity) == Decimal('48.000')

        response = auth_client.post(
            f'/api/sales/sales/{sale_id}/void/',
            {'reason': 'Customer cancelled'},
            format='json',
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.data['status'] == 'voided'
        assert response.data['void_reason'] == 'Customer cancelled'
        assert response.data['voided_at'] is not None
        stocked_product.refresh_from_db()
        assert money(stocked_product.stock_quantity) == Decimal('50.000')

    def test_receipt_data(self, auth_client, sale_payload):
        payload = dict(sale_payload)
        payload['payments'] = [{'amount': '17000.00', 'method': 'pos'}]
        created = auth_client.post('/api/sales/sales/', payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale_id = created.data['id']

        response = auth_client.get(f'/api/sales/sales/{sale_id}/receipt/')

        assert response.status_code == status.HTTP_200_OK
        data = response.data
        assert data['sale']['id'] == sale_id
        assert data['reference'] == data['sale']['reference']
        assert len(data['items']) == 1
        assert len(data['payments']) == 1
        assert money(data['total_amount']) == Decimal('17000.00')
        assert money(data['balance']) == Decimal('0.00')
        assert data['balance'] == data['balance_amount']

    def test_cross_business_denial(self, auth_client, other_auth_client, sale_payload, business):
        created = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale_id = created.data['id']

        assert other_auth_client.get(f'/api/sales/sales/{sale_id}/').status_code == status.HTTP_404_NOT_FOUND
        assert other_auth_client.get(f'/api/sales/sales/{sale_id}/receipt/').status_code == status.HTTP_404_NOT_FOUND
        assert (
            other_auth_client.post(
                f'/api/sales/sales/{sale_id}/void/',
                {'reason': 'not allowed'},
                format='json',
            ).status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert other_auth_client.get('/api/sales/sales/').data['results'] == []

        foreign_payload = dict(sale_payload)
        foreign_payload['business'] = str(business.id)
        assert (
            other_auth_client.post('/api/sales/sales/', foreign_payload, format='json').status_code
            == status.HTTP_403_FORBIDDEN
        )
        assert (
            other_auth_client.post('/api/sales/sales/', sale_payload, format='json').status_code
            == status.HTTP_400_BAD_REQUEST
        )
        assert (
            other_auth_client.post(
                '/api/sales/payments/',
                {
                    'payment_type': 'sale_payment',
                    'amount': '1000.00',
                    'sale': str(sale_id),
                },
                format='json',
            ).status_code
            == status.HTTP_400_BAD_REQUEST
        )

    def test_sale_update_cannot_reassign_business_or_customer(
        self,
        auth_client,
        sale_payload,
        business,
        other_business,
    ):
        created = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale = Sale.objects.get(id=created.data['id'])
        original_customer_id = sale.customer_id
        foreign_customer = Customer.objects.create(business=other_business, name='Foreign customer')

        response = auth_client.patch(
            f'/api/sales/sales/{sale.id}/',
            {
                'customer': str(foreign_customer.id),
            },
            format='json',
        )

        assert response.status_code == status.HTTP_200_OK
        sale.refresh_from_db()
        assert sale.business_id == business.id
        assert sale.customer_id == original_customer_id
        assert sale.customer_id != foreign_customer.id

    def test_payment_update_cannot_reassign_foreign_keys(
        self,
        auth_client,
        sale_payload,
        business,
        other_business,
        other_user,
    ):
        created_sale = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created_sale.status_code == status.HTTP_201_CREATED
        sale = Sale.objects.get(id=created_sale.data['id'])
        created_payment = auth_client.post(
            '/api/sales/payments/',
            {
                'payment_type': 'sale_payment',
                'amount': '1000.00',
                'sale': str(sale.id),
                'method': 'cash',
                'reference': 'PAY-ORIGINAL',
            },
            format='json',
        )
        assert created_payment.status_code == status.HTTP_201_CREATED
        payment = Payment.objects.get(id=created_payment.data['id'])
        original_sale_id = payment.sale_id
        original_customer_id = payment.customer_id
        original_recorded_by_id = payment.recorded_by_id

        foreign_sale = Sale.objects.create(
            business=other_business,
            created_by=other_user,
            reference='FOREIGN-SALE',
            sale_date=timezone.now(),
            total_amount=Decimal('1000.00'),
        )
        foreign_customer = Customer.objects.create(business=other_business, name='Foreign customer')
        foreign_supplier = Supplier.objects.create(
            business=other_business,
            name='Foreign supplier',
            phone='+2348011111111',
        )

        response = auth_client.patch(
            f'/api/sales/payments/{payment.id}/',
            {
                'sale': str(foreign_sale.id),
                'customer': str(foreign_customer.id),
                'supplier': str(foreign_supplier.id),
                'recorded_by': str(other_user.id),
            },
            format='json',
        )

        assert response.status_code == status.HTTP_200_OK
        payment.refresh_from_db()
        assert payment.business_id == business.id
        assert payment.sale_id == original_sale_id
        assert payment.sale_id != foreign_sale.id
        assert payment.customer_id == original_customer_id
        assert payment.customer_id != foreign_customer.id
        assert payment.supplier_id is None
        assert payment.recorded_by_id == original_recorded_by_id
        assert payment.recorded_by_id != other_user.id

    def test_list_is_business_scoped(self, auth_client, sale_payload):
        created = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED

        response = auth_client.get('/api/sales/sales/')

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1
        assert response.data['results'][0]['reference'] == created.data['reference']
    def test_rejects_negative_discount_and_tax(self, auth_client, sale_payload):
        for field in ('discount_amount', 'tax_amount'):
            payload = dict(sale_payload)
            payload[field] = '-1.00'
            response = auth_client.post('/api/sales/sales/', payload, format='json')
            assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_payment_direction_enforced(self, auth_client, sale_payload, customer):
        created = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale_id = created.data['id']
        response = auth_client.post(
            '/api/sales/payments/',
            {
                'payment_type': 'sale_payment',
                'amount': '1000.00',
                'sale': str(sale_id),
                'customer': str(customer.id),
                'direction': 'out',
            },
            format='json',
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_customer_repayment_capped_at_outstanding(self, auth_client, sale_payload, customer):
        created = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        response = auth_client.post(
            f'/api/customers/customers/{customer.id}/repayments/',
            {'amount': '999999.00'},
            format='json',
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_stale_sale_instance_cannot_overpay_during_payment_race(
        self,
        auth_client,
        sale_payload,
        customer,
        business,
    ):
        created = auth_client.post('/api/sales/sales/', sale_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale_for_first_payment = Sale.objects.get(id=created.data['id'])
        stale_sale_for_second_payment = Sale.objects.get(id=created.data['id'])

        record_payment(
            business,
            'sale_payment',
            Decimal('10000.00'),
            sale=sale_for_first_payment,
            customer=customer,
            reference='RACE-1',
            idempotency_key='race-payment-1',
        )

        with pytest.raises(ValidationError) as exc_info:
            record_payment(
                business,
                'sale_payment',
                Decimal('10000.00'),
                sale=stale_sale_for_second_payment,
                customer=customer,
                reference='RACE-2',
                idempotency_key='race-payment-2',
            )

        assert 'outstanding sale balance' in str(exc_info.value)
        sale_for_first_payment.refresh_from_db()
        assert money(sale_for_first_payment.paid_amount) == Decimal('10000.00')
        assert Payment.objects.filter(sale_id=sale_for_first_payment.id).count() == 1

    def test_voided_paid_sale_does_not_leave_negative_customer_debt(self, auth_client, sale_payload, customer):
        payload = dict(sale_payload)
        payload['payments'] = [{'amount': '17000.00', 'method': 'cash'}]
        created = auth_client.post('/api/sales/sales/', payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale_id = created.data['id']
        voided = auth_client.post(f'/api/sales/sales/{sale_id}/void/', {'reason': 'mistake'}, format='json')
        assert voided.status_code == status.HTTP_200_OK
        balance = auth_client.get(f'/api/customers/customers/{customer.id}/balance/')
        assert balance.status_code == status.HTTP_200_OK
        assert money(balance.data['balance']) == Decimal('0.00')

    def test_full_and_partial_sale_return(self, auth_client, sale_payload, stocked_product):
        payload = dict(sale_payload)
        payload['payments'] = [{'amount': '17000.00', 'method': 'cash'}]
        created = auth_client.post('/api/sales/sales/', payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        sale = created.data
        item_id = sale['items'][0]['id']

        partial = auth_client.post(
            f"/api/sales/sales/{sale['id']}/returns/",
            {'items': [{'sale_item_id': item_id, 'quantity': '1'}], 'reason': 'partial'},
            format='json',
        )
        assert partial.status_code == status.HTTP_200_OK
        assert money(partial.data['total_amount']) == Decimal('8500.00')
        stocked_product.refresh_from_db()
        assert money(stocked_product.stock_quantity) == Decimal('49.000')

        full = auth_client.post(
            f"/api/sales/sales/{sale['id']}/returns/",
            {'items': [{'sale_item_id': item_id, 'quantity': '1'}], 'reason': 'full'},
            format='json',
        )
        assert full.status_code == status.HTTP_200_OK
        assert money(full.data['total_amount']) == Decimal('0.00')
        stocked_product.refresh_from_db()
        assert money(stocked_product.stock_quantity) == Decimal('50.000')
