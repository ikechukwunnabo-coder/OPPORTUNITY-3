from decimal import Decimal

import pytest
from django.urls import include, path
from rest_framework import status

from apps.audit.models import AuditLog
from apps.customers.models import Customer
from apps.expenses.models import ExpenseCategory
from apps.inventory.models import InventoryMovement
from apps.products.models import Product
from apps.sales.models import Payment, Sale
from apps.synchronization.models import SyncOperation

urlpatterns = [
    path('api/expenses/', include('apps.expenses.urls')),
    path('api/inventory/', include('apps.inventory.urls')),
    path('api/products/', include('apps.products.urls')),
    path('api/reports/', include('apps.reports.urls')),
    path('api/sales/', include('apps.sales.urls')),
    path('api/sync/', include('apps.synchronization.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


def money(value):
    return Decimal(str(value))


def test_prompt12_business_scenario(auth_client, business, user):
    product_response = auth_client.post(
        '/api/products/products/',
        {
            'business': str(business.id),
            'name': 'Shirt',
            'sku': 'SHIRT-P12',
            'selling_price': '12000.00',
            'cost_price': '8000.00',
            'stock_quantity': '20.000',
            'reorder_level': '5.000',
        },
        format='json',
    )
    assert product_response.status_code == status.HTTP_201_CREATED
    product = Product.objects.get(id=product_response.json()['id'])

    customer = Customer.objects.create(
        business=business,
        name='Prompt 12 Customer',
        phone='+2348012345678',
    )
    category = ExpenseCategory.objects.create(business=business, name='Transport')

    sale_payload = {
        'customer': str(customer.id),
        'items': [
            {
                'product': str(product.id),
                'quantity': '5',
                'unit_price': '12000.00',
            }
        ],
        'payments': [
            {
                'amount': '40000.00',
                'method': 'bank_transfer',
                'reference': 'P12-BANK-PAYMENT',
            }
        ],
        'discount_amount': '0',
        'tax_amount': '0',
        'currency': 'NGN',
        'idempotency_key': 'prompt12-first-sale',
    }
    sale_response = auth_client.post('/api/sales/sales/', sale_payload, format='json')
    assert sale_response.status_code == status.HTTP_201_CREATED
    sale_data = sale_response.json()
    sale = Sale.objects.get(id=sale_data['id'])

    expense_response = auth_client.post(
        '/api/expenses/expenses/',
        {
            'business': str(business.id),
            'category': str(category.id),
            'description': 'Transportation',
            'amount': '5000.00',
            'currency': 'NGN',
            'expense_date': '2026-11-29T10:00:00Z',
            'payment_method': 'cash',
            'reference': 'P12-TRANSPORT',
        },
        format='json',
    )
    assert expense_response.status_code == status.HTTP_201_CREATED

    duplicate_sale_response = auth_client.post('/api/sales/sales/', sale_payload, format='json')
    assert duplicate_sale_response.status_code == status.HTTP_201_CREATED
    assert duplicate_sale_response.json()['id'] == str(sale.id)
    assert Sale.objects.count() == 1

    balance_response = auth_client.get(f'/api/inventory/balance/?product={product.id}')
    assert balance_response.status_code == status.HTTP_200_OK
    balance_data = balance_response.json()
    assert money(balance_data['stock_quantity']) == Decimal('15.000')
    assert money(balance_data['ledger_balance']) == Decimal('15.000')
    product.refresh_from_db()
    assert product.stock_quantity == Decimal('15.000')
    assert product.cost_price == Decimal('8000.00')
    assert InventoryMovement.objects.filter(product=product).count() == 2
    assert sum(
        (movement.quantity for movement in InventoryMovement.objects.filter(product=product)),
        Decimal('0.000'),
    ) == Decimal('15.000')

    assert money(sale_data['total_amount']) == Decimal('60000.00')
    assert money(sale_data['paid_amount']) == Decimal('40000.00')
    assert money(sale_data['balance_amount']) == Decimal('20000.00')
    assert sale.customer_id == customer.id
    assert sale.status == 'completed'
    payment = Payment.objects.get(sale=sale, payment_type='sale_payment')
    assert payment.method == 'bank_transfer'
    assert money(payment.amount) == Decimal('40000.00')

    sales_summary = auth_client.get('/api/reports/sales-summary/').json()
    assert money(sales_summary['gross_sales']) == Decimal('60000.00')
    assert money(sales_summary['payments_received']) == Decimal('40000.00')
    assert money(sales_summary['outstanding']) == Decimal('20000.00')

    customer_debts = auth_client.get('/api/reports/customer-debts/').json()
    assert customer_debts['customers_with_debt'] == 1
    assert money(customer_debts['total_outstanding']) == Decimal('20000.00')
    assert customer_debts['rows'][0]['customer'] == customer.name
    assert money(customer_debts['rows'][0]['balance']) == Decimal('20000.00')

    profit_and_loss = auth_client.get('/api/reports/profit-and-loss/').json()
    assert money(profit_and_loss['revenue']) == Decimal('60000.00')
    assert money(profit_and_loss['cost_of_goods_sold']) == Decimal('40000.00')
    assert money(profit_and_loss['gross_profit']) == Decimal('20000.00')
    assert money(profit_and_loss['operating_expenses']) == Decimal('5000.00')
    assert money(profit_and_loss['operating_profit']) == Decimal('15000.00')

    inventory_summary = auth_client.get('/api/reports/inventory-summary/').json()
    assert inventory_summary['product_count'] == 1
    assert money(inventory_summary['inventory_value']) == Decimal('120000.000')

    expense_summary = auth_client.get('/api/reports/expense-summary/').json()
    assert expense_summary['expense_count'] == 1
    assert money(expense_summary['operating_expenses']) == Decimal('5000.00')

    sync_payload = {
        'business': str(business.id),
        'entity_type': 'sale',
        'entity_id': f'sale-{sale.id}',
        'operation': 'create',
        'idempotency_key': 'prompt12-offline-sale',
        'payload': {'id': str(sale.id), 'reference': sale.reference},
        'status': 'synced',
    }
    first_sync = auth_client.post('/api/sync/operations/', sync_payload, format='json')
    second_sync = auth_client.post('/api/sync/operations/', sync_payload, format='json')
    assert first_sync.status_code == status.HTTP_201_CREATED
    assert second_sync.status_code == status.HTTP_200_OK
    assert second_sync.json()['id'] == first_sync.json()['id']
    assert str(first_sync.json()['entity_id']) == str(sale.id)
    assert SyncOperation.objects.filter(idempotency_key='prompt12-offline-sale').count() == 1

    actions = set(AuditLog.objects.filter(business=business).values_list('action', flat=True))
    assert {'sale_created', 'payment_recorded'}.issubset(actions)
