from decimal import Decimal

import pytest
from django.urls import include, path
from rest_framework import status

from apps.audit.models import AuditLog
from apps.inventory.services import apply_movement
from apps.products.models import Product
from apps.purchases.models import Purchase, PurchaseItem
from apps.suppliers.models import Supplier

urlpatterns = [
    path('api/purchases/', include('apps.purchases.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


@pytest.fixture
def supplier(business):
    return Supplier.objects.create(
        business=business,
        name='Lagos Fabrics Ltd',
        phone='+2348010000002',
    )


@pytest.fixture
def purchase_payload(product, supplier):
    return {
        'supplier': str(supplier.id),
        'purchase_date': '2026-01-15T10:00:00Z',
        'items': [
            {
                'product': str(product.id),
                'quantity': '2',
                'unit_cost': '6000.00',
            }
        ],
        'tax_amount': '500.00',
        'currency': 'NGN',
        'notes': 'Restock',
        'reference': 'PUR-TEST-001',
    }


class TestPurchasesApi:
    def test_purchase_creation_updates_stock_and_cost(self, auth_client, purchase_payload, product):
        response = auth_client.post('/api/purchases/purchases/', purchase_payload, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        data = response.data
        assert data['reference'] == 'PUR-TEST-001'
        assert data['status'] == 'completed'
        assert Decimal(data['subtotal_amount']) == Decimal('12000.00')
        assert Decimal(data['tax_amount']) == Decimal('500.00')
        assert Decimal(data['total_amount']) == Decimal('12500.00')
        assert Decimal(data['balance_amount']) == Decimal('12500.00')
        assert len(data['items']) == 1
        assert data['items'][0]['line_total'] == '12000.00'

        product.refresh_from_db()
        assert Decimal(product.stock_quantity) == Decimal('2.000')
        assert Decimal(product.cost_price) == Decimal('6000.00')
        assert Purchase.objects.count() == 1
        assert PurchaseItem.objects.count() == 1
        assert AuditLog.objects.filter(action='purchase_created', entity_type='purchase').exists()

        purchase_id = data['id']
        assert (
            auth_client.patch(
                f'/api/purchases/purchases/{purchase_id}/',
                {'notes': 'changed'},
                format='json',
            ).status_code
            == status.HTTP_405_METHOD_NOT_ALLOWED
        )

    def test_weighted_average_cost_after_purchase(self, auth_client, purchase_payload, product, business):
        apply_movement(
            product,
            'opening',
            '10',
            '5000.00',
            business=business,
            performed_by=auth_client.user,
            idempotency_key='purchase-opening-stock',
        )
        payload = dict(purchase_payload)
        payload['items'] = [{'product': str(product.id), 'quantity': '10', 'unit_cost': '7000.00'}]

        response = auth_client.post('/api/purchases/purchases/', payload, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        product.refresh_from_db()
        assert Decimal(product.stock_quantity) == Decimal('20.000')
        assert Decimal(product.cost_price) == Decimal('6000.00')

    def test_supplier_payment_updates_amount_paid(self, auth_client, purchase_payload):
        created = auth_client.post('/api/purchases/purchases/', purchase_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        purchase_id = created.data['id']

        response = auth_client.post(
            f'/api/purchases/purchases/{purchase_id}/supplier-payments/',
            {
                'amount': '2000.00',
                'method': 'bank_transfer',
                'reference': 'SUP-PAY-001',
                'idempotency_key': 'supplier-payment-001',
            },
            format='json',
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['payment_type'] == 'supplier_payment'
        assert Decimal(response.data['amount']) == Decimal('2000.00')
        purchase = Purchase.objects.get(id=purchase_id)
        assert Decimal(purchase.amount_paid) == Decimal('2000.00')

        detail = auth_client.get(f'/api/purchases/purchases/{purchase_id}/')
        assert Decimal(detail.data['amount_paid']) == Decimal('2000.00')
        assert Decimal(detail.data['balance_amount']) == Decimal('10500.00')

    def test_cross_business_denial(
        self,
        auth_client,
        other_auth_client,
        purchase_payload,
        business,
        other_business,
    ):
        created = auth_client.post('/api/purchases/purchases/', purchase_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        purchase_id = created.data['id']

        assert other_auth_client.get(f'/api/purchases/purchases/{purchase_id}/').status_code == status.HTTP_404_NOT_FOUND
        assert (
            other_auth_client.post(
                f'/api/purchases/purchases/{purchase_id}/supplier-payments/',
                {'amount': '1000.00'},
                format='json',
            ).status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert other_auth_client.get('/api/purchases/purchases/').data['results'] == []

        foreign_supplier = Supplier.objects.create(
            business=other_business,
            name='Foreign Supplier',
            phone='+2348099999999',
        )
        foreign_payload = dict(purchase_payload)
        foreign_payload['supplier'] = str(foreign_supplier.id)
        assert (
            auth_client.post('/api/purchases/purchases/', foreign_payload, format='json').status_code
            == status.HTTP_400_BAD_REQUEST
        )

        foreign_product = Product.objects.create(
            business=other_business,
            name='Foreign item',
            sku='FOREIGN-1',
            selling_price='100.00',
        )
        product_payload = dict(purchase_payload)
        product_payload['items'] = [
            {'product': str(foreign_product.id), 'quantity': '1', 'unit_cost': '100.00'}
        ]
        assert (
            auth_client.post('/api/purchases/purchases/', product_payload, format='json').status_code
            == status.HTTP_400_BAD_REQUEST
        )

        foreign_business_payload = dict(purchase_payload)
        foreign_business_payload['business'] = str(other_business.id)
        assert (
            auth_client.post('/api/purchases/purchases/', foreign_business_payload, format='json').status_code
            == status.HTTP_403_FORBIDDEN
        )
        assert (
            other_auth_client.post('/api/purchases/purchases/', purchase_payload, format='json').status_code
            == status.HTTP_400_BAD_REQUEST
        )
    def test_purchase_void_reverses_stock(self, auth_client, purchase_payload, product):
        created = auth_client.post('/api/purchases/purchases/', purchase_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        purchase_id = created.data['id']
        product.refresh_from_db()
        assert Decimal(product.stock_quantity) == Decimal('2.000')
        response = auth_client.post(f'/api/purchases/purchases/{purchase_id}/void/', {'reason': 'bad'}, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['status'] == 'voided'
        product.refresh_from_db()
        assert Decimal(product.stock_quantity) == Decimal('0.000')

    def test_supplier_payment_capped_at_outstanding(self, auth_client, purchase_payload):
        created = auth_client.post('/api/purchases/purchases/', purchase_payload, format='json')
        assert created.status_code == status.HTTP_201_CREATED
        purchase_id = created.data['id']
        response = auth_client.post(
            f'/api/purchases/purchases/{purchase_id}/supplier-payments/',
            {'amount': '999999.00'},
            format='json',
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
