from decimal import Decimal

import pytest
from django.urls import include, path
from rest_framework import status

from apps.purchases.services import create_purchase, record_supplier_payment
from apps.suppliers.models import Supplier

urlpatterns = [
    path('api/suppliers/', include('apps.suppliers.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


@pytest.fixture
def supplier(business):
    return Supplier.objects.create(
        business=business,
        name='Ada Textiles',
        contact_name='Ada Okafor',
        phone='+2348010000001',
        email='ada@textiles.example',
        address='Lagos, Nigeria',
        payment_terms='Net 30',
    )


@pytest.fixture
def supplier_payload():
    return {
        'name': 'Ada Textiles',
        'contact_name': 'Ada Okafor',
        'phone': '+2348010000001',
        'email': 'ada@textiles.example',
        'address': 'Lagos, Nigeria',
        'payment_terms': 'Net 30',
        'is_active': True,
    }


class TestSuppliersApi:
    def test_supplier_crud_and_search(self, auth_client, business, supplier_payload):
        created = auth_client.post('/api/suppliers/suppliers/', supplier_payload, format='json')

        assert created.status_code == status.HTTP_201_CREATED
        assert created.data['name'] == 'Ada Textiles'
        assert created.data['is_deleted'] is False

        supplier_id = created.data['id']
        listed = auth_client.get('/api/suppliers/suppliers/?search=Ada')
        assert listed.status_code == status.HTTP_200_OK
        assert [row['id'] for row in listed.data['results']] == [supplier_id]

        detail = auth_client.get(f'/api/suppliers/suppliers/{supplier_id}/')
        assert detail.status_code == status.HTTP_200_OK
        assert detail.data['phone'] == '+2348010000001'

        updated = auth_client.patch(
            f'/api/suppliers/suppliers/{supplier_id}/',
            {'phone': '+2348010000002', 'payment_terms': 'Net 45'},
            format='json',
        )
        assert updated.status_code == status.HTTP_200_OK
        assert updated.data['phone'] == '+2348010000002'
        assert updated.data['payment_terms'] == 'Net 45'

        deleted = auth_client.delete(f'/api/suppliers/suppliers/{supplier_id}/')
        assert deleted.status_code == status.HTTP_204_NO_CONTENT
        assert Supplier.objects.get(id=supplier_id).is_deleted is True
        assert auth_client.get('/api/suppliers/suppliers/').data['results'] == []

    def test_balance_and_purchase_history(self, auth_client, supplier, product, business):
        purchase = create_purchase(
            business,
            supplier,
            None,
            [{'product': product.id, 'quantity': '2', 'unit_cost': '6000.00'}],
            tax_amount='0',
        )
        record_supplier_payment(purchase, '2000.00', recorded_by=auth_client.user)

        balance = auth_client.get(f'/api/suppliers/suppliers/{supplier.id}/balance/')
        assert balance.status_code == status.HTTP_200_OK
        assert Decimal(balance.data['balance']) == Decimal('10000.00')
        assert balance.data['balance'] == balance.data['balance_amount']

        history = auth_client.get(f'/api/suppliers/suppliers/{supplier.id}/purchase-history/')
        assert history.status_code == status.HTTP_200_OK
        assert history.data['count'] == 1
        assert len(history.data['purchases']) == 1
        assert history.data['purchases'][0]['reference'] == purchase.reference
        assert Decimal(history.data['purchases'][0]['total_amount']) == Decimal('12000.00')

    def test_cross_business_denial(self, auth_client, other_auth_client, supplier, other_business, supplier_payload):
        Supplier.objects.create(
            business=other_business,
            name='Foreign Supplier',
            phone='+2348099999999',
        )

        assert other_auth_client.get(f'/api/suppliers/suppliers/{supplier.id}/').status_code == status.HTTP_404_NOT_FOUND
        assert (
            other_auth_client.get(f'/api/suppliers/suppliers/{supplier.id}/balance/').status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert (
            other_auth_client.get(f'/api/suppliers/suppliers/{supplier.id}/purchase-history/').status_code
            == status.HTTP_404_NOT_FOUND
        )
        visible_ids = [row['id'] for row in other_auth_client.get('/api/suppliers/suppliers/').data['results']]
        assert str(supplier.id) not in visible_ids

        foreign_payload = dict(supplier_payload)
        foreign_payload['business'] = str(other_business.id)
        assert (
            auth_client.post('/api/suppliers/suppliers/', foreign_payload, format='json').status_code
            == status.HTTP_403_FORBIDDEN
        )
