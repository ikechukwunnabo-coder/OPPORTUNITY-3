import pytest
from django.urls import include, path

from apps.inventory.models import InventoryAdjustment
from apps.products.models import Product

urlpatterns = [
    path('api/products/', include('apps.products.urls')),
    path('api/inventory/', include('apps.inventory.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


def test_opening_stock_updates_product_and_ledger(auth_client, product):
    response = auth_client.post(
        '/api/inventory/opening-stock/',
        {
            'product': str(product.id),
            'quantity': '25.000',
            'unit_cost': '100.00',
            'note': 'Opening stock',
        },
        format='json',
    )
    assert response.status_code == 201
    assert response.json()['movement_type'] == 'opening'
    assert response.json()['quantity'] == '25.000'

    product.refresh_from_db()
    assert str(product.stock_quantity) == '25.000'
    assert str(product.cost_price) == '100.00'

    balance_response = auth_client.get(f'/api/inventory/balance/?product={product.id}')
    assert balance_response.status_code == 200
    balance = balance_response.json()
    assert balance['product'] == str(product.id)
    assert balance['stock_quantity'] == '25.000'
    assert balance['ledger_balance'] == '25.000'
    assert balance['units'] == product.unit

    movements_response = auth_client.get(
        f'/api/inventory/movements/?product={product.id}&movement_type=opening'
    )
    assert movements_response.status_code == 200
    assert len(movements_response.json()['results']) == 1


def test_adjustment_is_applied(auth_client, product):
    opening_response = auth_client.post(
        '/api/inventory/opening-stock/',
        {'product': str(product.id), 'quantity': '20.000', 'unit_cost': '50.00'},
        format='json',
    )
    assert opening_response.status_code == 201

    adjustment_response = auth_client.post(
        '/api/inventory/adjustments/',
        {
            'product': str(product.id),
            'adjustment_type': 'correction',
            'quantity_delta': '-5.000',
            'reason': 'Stock count correction',
        },
        format='json',
    )
    assert adjustment_response.status_code == 201
    adjustment = adjustment_response.json()
    assert adjustment['status'] == 'applied'
    assert adjustment['applied_at'] is not None

    product.refresh_from_db()
    assert str(product.stock_quantity) == '15.000'

    movements_response = auth_client.get(
        f'/api/inventory/movements/?product={product.id}&movement_type=correction'
    )
    assert len(movements_response.json()['results']) == 1


def test_insufficient_stock_adjustment_is_rejected(auth_client, product):
    opening_response = auth_client.post(
        '/api/inventory/opening-stock/',
        {'product': str(product.id), 'quantity': '5.000', 'unit_cost': '50.00'},
        format='json',
    )
    assert opening_response.status_code == 201

    adjustment_response = auth_client.post(
        '/api/inventory/adjustments/',
        {
            'product': str(product.id),
            'adjustment_type': 'damage',
            'quantity_delta': '-10.000',
            'reason': 'Damaged goods',
        },
        format='json',
    )
    assert adjustment_response.status_code == 400

    product.refresh_from_db()
    assert str(product.stock_quantity) == '5.000'
    assert not InventoryAdjustment.objects.filter(product=product).exists()


def test_low_stock_returns_only_tracked_products_at_or_below_reorder_level(
    auth_client,
    business,
    product,
):
    Product.objects.create(
        business=business,
        name='Healthy stock item',
        sku='STOCK-OK-1',
        selling_price='10.00',
        stock_quantity='20.000',
        reorder_level='5.000',
    )
    Product.objects.create(
        business=business,
        name='Untracked item',
        sku='STOCK-OFF-1',
        selling_price='10.00',
        stock_quantity='0.000',
        reorder_level='10.000',
        track_inventory=False,
    )

    response = auth_client.get('/api/inventory/low-stock/')
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert [item['id'] for item in data] == [str(product.id)]


def test_inventory_cross_business_access_is_denied(auth_client, other_auth_client, business, product):
    denied_movements = other_auth_client.get(f'/api/inventory/movements/?business={business.id}')
    assert denied_movements.status_code == 403

    own_movements = other_auth_client.get('/api/inventory/movements/')
    assert own_movements.status_code == 200
    assert own_movements.json()['results'] == []

    denied_balance = other_auth_client.get(f'/api/inventory/balance/?product={product.id}')
    assert denied_balance.status_code == 404

    denied_opening = other_auth_client.post(
        '/api/inventory/opening-stock/',
        {'product': str(product.id), 'quantity': '1.000', 'unit_cost': '1.00'},
        format='json',
    )
    assert denied_opening.status_code == 400

    denied_adjustment = other_auth_client.post(
        '/api/inventory/adjustments/',
        {
            'business': str(business.id),
            'product': str(product.id),
            'adjustment_type': 'correction',
            'quantity_delta': '-1.000',
            'reason': 'Not allowed',
        },
        format='json',
    )
    assert denied_adjustment.status_code == 403

    assert auth_client.get('/api/inventory/low-stock/').status_code == 200
def test_inventory_reconciliation_endpoint(auth_client, product):
    opening = auth_client.post(
        '/api/inventory/opening-stock/',
        {'product': str(product.id), 'quantity': '10.000', 'unit_cost': '100.00'},
        format='json',
    )
    assert opening.status_code == 201
    response = auth_client.get('/api/inventory/reconciliation/')
    assert response.status_code == 200
    data = response.json()
    assert data['product_count'] >= 1
    assert 'total_valuation' in data
    assert 'rows' in data
    row = next(r for r in data['rows'] if r['product_id'] == str(product.id))
    assert row['cached_quantity'] == '10.000'
    assert row['ledger_quantity'] == '10.000'
    assert row['delta'] == '0.000'
