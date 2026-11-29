from decimal import Decimal

import pytest
from django.urls import include, path

from apps.inventory.models import InventoryMovement
from apps.products.models import Product, ProductCategory

urlpatterns = [
    path('api/products/', include('apps.products.urls')),
    path('api/inventory/', include('apps.inventory.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


def test_product_crud_search_and_filters(auth_client, business, product):
    category_response = auth_client.post(
        '/api/products/categories/',
        {'business': str(business.id), 'name': 'Wax prints'},
        format='json',
    )
    assert category_response.status_code == 201
    category_id = category_response.json()['id']

    create_response = auth_client.post(
        '/api/products/products/',
        {
            'business': str(business.id),
            'category': category_id,
            'name': 'Hollandaise wax',
            'sku': 'FAB-HOL-002',
            'barcode': 'SCAN-7788',
            'selling_price': '1200.00',
        },
        format='json',
    )
    assert create_response.status_code == 201
    created = create_response.json()
    assert created['business'] == str(business.id)
    assert created['category'] == category_id

    search_response = auth_client.get('/api/products/products/?search=SCAN-7788')
    assert search_response.status_code == 200
    assert [item['sku'] for item in search_response.json()['results']] == ['FAB-HOL-002']

    filter_response = auth_client.get(
        f'/api/products/products/?category={category_id}&is_active=true'
    )
    assert filter_response.status_code == 200
    assert [item['id'] for item in filter_response.json()['results']] == [created['id']]

    detail_url = f'/api/products/products/{created["id"]}/'
    patch_response = auth_client.patch(
        detail_url,
        {'name': 'Hollandaise wax print'},
        format='json',
    )
    assert patch_response.status_code == 200
    assert patch_response.json()['name'] == 'Hollandaise wax print'

    delete_response = auth_client.delete(detail_url)
    assert delete_response.status_code == 204
    assert auth_client.get(detail_url).status_code == 404


def test_product_create_infers_single_membership(auth_client, business):
    response = auth_client.post(
        '/api/products/products/',
        {'name': 'No business payload', 'sku': 'NBP-1', 'selling_price': '100.00'},
        format='json',
    )
    assert response.status_code == 201
    assert response.json()['business'] == str(business.id)


def test_cross_business_product_access_is_denied(
    auth_client,
    other_auth_client,
    product,
    other_business,
):
    denied_list = auth_client.get(f'/api/products/products/?business={other_business.id}')
    assert denied_list.status_code == 403

    detail_url = f'/api/products/products/{product.id}/'
    assert other_auth_client.get(detail_url).status_code == 404

    create_response = other_auth_client.post(
        '/api/products/products/',
        {
            'business': str(product.business_id),
            'name': 'Foreign product',
            'sku': 'FOREIGN-1',
            'selling_price': '10.00',
        },
        format='json',
    )
    assert create_response.status_code == 403
    assert not Product.objects.filter(sku='FOREIGN-1').exists()


def test_product_rejects_category_from_other_business(auth_client, other_business):
    category = ProductCategory.objects.create(business=other_business, name='Foreign category')
    response = auth_client.post(
        '/api/products/products/',
        {
            'name': 'Bad product',
            'sku': 'BAD-1',
            'selling_price': '10.00',
            'category': str(category.id),
        },
        format='json',
    )
    assert response.status_code == 400


def test_product_create_records_opening_stock_in_ledger(auth_client, business, user):
    response = auth_client.post(
        '/api/products/products/',
        {
            'business': str(business.id),
            'name': 'Opening stock product',
            'sku': 'OPEN-1',
            'selling_price': '1500.00',
            'cost_price': '900.00',
            'stock_quantity': '25.000',
        },
        format='json',
    )

    assert response.status_code == 201
    product = Product.objects.get(id=response.json()['id'])
    assert product.stock_quantity == Decimal('25.000')
    assert product.cost_price == Decimal('900.00')

    movement = InventoryMovement.objects.get(product=product)
    assert movement.business_id == business.id
    assert movement.movement_type == 'opening'
    assert movement.quantity == Decimal('25.000')
    assert movement.unit_cost == Decimal('900.00')
    assert movement.performed_by_id == user.id
    assert movement.idempotency_key == f'product-opening-{product.pk}'
