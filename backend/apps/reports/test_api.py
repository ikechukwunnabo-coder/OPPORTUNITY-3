from datetime import datetime, timezone as dt_timezone
from decimal import Decimal

import pytest
from django.urls import include, path
from rest_framework import status

from apps.customers.models import Customer
from apps.expenses.models import Expense, ExpenseCategory
from apps.sales.models import Payment, Sale, SaleItem

urlpatterns = [
    path('api/inventory/', include('apps.inventory.urls')),
    path('api/purchases/', include('apps.purchases.urls')),
    path('api/reports/', include('apps.reports.urls')),
    path('api/sales/', include('apps.sales.urls')),
]


pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]

REPORT_PATHS = (
    '/api/reports/sales-summary/',
    '/api/reports/expense-summary/',
    '/api/reports/inventory-summary/',
    '/api/reports/customer-debts/',
    '/api/reports/profit-and-loss/',
    '/api/reports/dashboard/',
)


@pytest.fixture
def report_data(business, product, user):
    january = datetime(2026, 1, 15, 10, 0, tzinfo=dt_timezone.utc)
    february = datetime(2026, 2, 10, 10, 0, tzinfo=dt_timezone.utc)

    january_sale = Sale.objects.create(
        business=business,
        reference='RPT-JAN-001',
        sale_date=january,
        total_amount='10000.00',
        paid_amount='4000.00',
        status='completed',
        created_by=user,
    )
    SaleItem.objects.create(
        sale=january_sale,
        product=product,
        product_name=product.name,
        quantity='1',
        unit_price='10000.00',
        unit_cost='6000.00',
        line_total='10000.00',
    )

    customer = Customer.objects.create(
        business=business,
        name='Credit Customer',
        phone='+2348010000777',
    )
    Sale.objects.create(
        business=business,
        customer=customer,
        reference='RPT-JAN-002',
        sale_date=january,
        total_amount='3000.00',
        paid_amount='0.00',
        status='completed',
        created_by=user,
    )
    Sale.objects.create(
        business=business,
        reference='RPT-FEB-001',
        sale_date=february,
        total_amount='5000.00',
        paid_amount='5000.00',
        status='completed',
        created_by=user,
    )

    Payment.objects.create(
        business=business,
        payment_type='owner_contribution',
        direction='in',
        amount='2000.00',
        payment_date=january,
        recorded_by=user,
    )
    Payment.objects.create(
        business=business,
        payment_type='owner_withdrawal',
        direction='out',
        amount='500.00',
        payment_date=january,
        recorded_by=user,
    )

    category = ExpenseCategory.objects.create(business=business, name='Operations')
    Expense.objects.create(
        business=business,
        category=category,
        description='Fuel',
        amount='1500.00',
        currency='NGN',
        expense_date=january,
        payment_method='cash',
        reference='RPT-EXP-001',
        recorded_by=user,
    )
    Expense.objects.create(
        business=business,
        category=category,
        description='Rent',
        amount='2500.00',
        currency='NGN',
        expense_date=february,
        payment_method='bank_transfer',
        reference='RPT-EXP-002',
        recorded_by=user,
    )


def test_all_report_endpoints_are_available(auth_client, report_data):
    for path in REPORT_PATHS:
        response = auth_client.get(path)
        assert response.status_code == status.HTTP_200_OK
        assert isinstance(response.json(), dict)


def test_sales_summary_and_date_filters(auth_client, business, report_data):
    all_time = auth_client.get('/api/reports/sales-summary/')
    assert all_time.status_code == status.HTTP_200_OK
    data = all_time.json()
    assert data['sales_count'] == 3
    assert Decimal(data['gross_sales']) == Decimal('18000.00')
    assert Decimal(data['discounts']) == Decimal('0.00')
    assert Decimal(data['net_sales']) == Decimal('18000.00')
    assert Decimal(data['total_billed']) == Decimal('18000.00')
    assert Decimal(data['payments_received']) == Decimal('9000.00')

    assert Decimal(data['outstanding']) == Decimal('9000.00')

    explicit_business = auth_client.get(
        f'/api/reports/sales-summary/?business={business.id}'
    )
    assert explicit_business.status_code == status.HTTP_200_OK
    assert explicit_business.json() == data

    january = auth_client.get(
        '/api/reports/sales-summary/?date_from=2026-01-01&date_to=2026-01-31'
    ).json()
    assert january['sales_count'] == 2
    assert Decimal(january['gross_sales']) == Decimal('13000.00')
    assert Decimal(january['outstanding']) == Decimal('9000.00')


def test_expense_summary_and_invalid_dates(auth_client, report_data):
    all_time = auth_client.get('/api/reports/expense-summary/').json()
    assert all_time['expense_count'] == 2
    assert Decimal(all_time['operating_expenses']) == Decimal('4000.00')

    january = auth_client.get(
        '/api/reports/expense-summary/?date_from=2026-01-01&date_to=2026-01-31'
    ).json()
    assert january['expense_count'] == 1
    assert Decimal(january['operating_expenses']) == Decimal('1500.00')

    invalid = auth_client.get('/api/reports/expense-summary/?date_from=15-01-2026')
    assert invalid.status_code == status.HTTP_400_BAD_REQUEST


def test_inventory_summary(auth_client, report_data):
    response = auth_client.get('/api/reports/inventory-summary/')

    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data['product_count'] == 1
    assert Decimal(data['inventory_value']) == Decimal('0.000')
    assert data['low_stock_count'] == 1
    assert Decimal(data['low_stock_products'][0]['stock']) == Decimal('0.000')
    assert Decimal(data['low_stock_products'][0]['reorder_level']) == Decimal('10.000')


def test_customer_debt_report(auth_client, report_data):
    response = auth_client.get('/api/reports/customer-debts/')

    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data['customers_with_debt'] == 1
    assert Decimal(data['total_outstanding']) == Decimal('3000.00')
    assert data['rows'][0]['customer'] == 'Credit Customer'
    assert Decimal(data['rows'][0]['balance']) == Decimal('3000.00')


def test_profit_and_loss(auth_client, report_data):
    all_time = auth_client.get('/api/reports/profit-and-loss/').json()
    assert Decimal(all_time['revenue']) == Decimal('18000.00')
    assert Decimal(all_time['cost_of_goods_sold']) == Decimal('6000.00')
    assert Decimal(all_time['gross_profit']) == Decimal('12000.00')
    assert Decimal(all_time['operating_expenses']) == Decimal('4000.00')
    assert Decimal(all_time['operating_profit']) == Decimal('8000.00')
    assert Decimal(all_time['owner_contributions']) == Decimal('2000.00')
    assert Decimal(all_time['owner_withdrawals']) == Decimal('500.00')

    january = auth_client.get(
        '/api/reports/profit-and-loss/?date_from=2026-01-01&date_to=2026-01-31'
    ).json()
    assert Decimal(january['gross_profit']) == Decimal('7000.00')
    assert Decimal(january['operating_profit']) == Decimal('5500.00')


def test_report_cross_business_denial(auth_client, other_auth_client, business, other_business, report_data):
    for path in REPORT_PATHS:
        response = auth_client.get(f'{path}?business={other_business.id}')
        assert response.status_code == status.HTTP_403_FORBIDDEN

    own_report = other_auth_client.get('/api/reports/sales-summary/')
    assert own_report.status_code == status.HTTP_200_OK
    assert own_report.json()['sales_count'] == 0

    assert (
        other_auth_client.get(
            f'/api/reports/sales-summary/?business={business.id}'
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )


def test_dashboard_endpoint(auth_client, report_data):
    response = auth_client.get('/api/reports/dashboard/')
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    for key in (
        'today_sales',
        'month_sales',
        'month_expenses',
        'gross_profit',
        'operating_profit',
        'outstanding_customer_debt',
        'inventory_valuation',
        'low_stock_count',
        'recent_transactions',
    ):
        assert key in data
    assert isinstance(data['recent_transactions'], list)


def test_dashboard_recent_activity_includes_expense_records(auth_client, report_data):
    data = auth_client.get('/api/reports/dashboard/').json()

    expenses = [item for item in data['recent_transactions'] if item['type'] == 'expense']
    assert len(expenses) == 2
    assert {item['description'] for item in expenses} == {'Fuel', 'Rent'}
    assert all(Decimal(item['amount']) > 0 for item in expenses)


def test_dashboard_reports_consistent_after_void(auth_client, report_data, business):
    from apps.inventory.services import apply_movement
    from apps.products.models import Product

    customer = Customer.objects.create(business=business, name='Dash C', phone='+2348000000001')
    product = Product.objects.create(
        business=business,
        name='Dash P',
        sku='DASH-1',
        selling_price='100.00',
        cost_price='50.00',
    )
    apply_movement(product, 'opening', '10', '50.00', business=business, idempotency_key='dash-open')
    sale = auth_client.post(
        '/api/sales/sales/',
        {
            'customer': str(customer.id),
            'items': [{'product': str(product.id), 'quantity': '1', 'unit_price': '100.00'}],
            'payments': [{'amount': '100.00'}],
        },
        format='json',
    )
    assert sale.status_code == status.HTTP_201_CREATED
    sale_id = sale.data['id']
    void = auth_client.post(f'/api/sales/sales/{sale_id}/void/', {'reason': 'x'}, format='json')
    assert void.status_code == status.HTTP_200_OK

    sale_record = Sale.objects.get(id=sale_id)
    assert Payment.objects.filter(
        business=business,
        sale=sale_record,
        payment_type='sale_refund',
        amount='100.00',
    ).exists()

    dashboard = auth_client.get('/api/reports/dashboard/')
    assert dashboard.status_code == status.HTTP_200_OK
    assert Decimal(dashboard.json()['outstanding_customer_debt']) == Decimal('3000.00')

    summary = auth_client.get('/api/reports/sales-summary/')
    assert Decimal(summary.json()['payments_received']) == Decimal('9000.00')


def test_cogs_after_purchase_price_change(auth_client, business, product, user):
    from apps.inventory.services import apply_movement

    apply_movement(
        product,
        'opening',
        '10',
        '100.00',
        business=business,
        performed_by=user,
        idempotency_key='cogs-open',
    )
    first_sale = auth_client.post(
        '/api/sales/sales/',
        {'items': [{'product': str(product.id), 'quantity': '1', 'unit_price': '200.00'}]},
        format='json',
    )
    assert first_sale.status_code == status.HTTP_201_CREATED

    purchase = auth_client.post(
        '/api/purchases/purchases/',
        {
            'purchase_date': '2026-01-01T00:00:00Z',
            'items': [{'product': str(product.id), 'quantity': '10', 'unit_cost': '300.00'}],
            'reference': 'PUR-COGS-1',
        },
        format='json',
    )
    assert purchase.status_code == status.HTTP_201_CREATED
    product.refresh_from_db()
    expected_cost = ((Decimal('9') * Decimal('100')) + (Decimal('10') * Decimal('300'))) / Decimal('19')
    assert Decimal(product.cost_price) == expected_cost.quantize(Decimal('0.01'))

    second_sale = auth_client.post(
        '/api/sales/sales/',
        {'items': [{'product': str(product.id), 'quantity': '1', 'unit_price': '300.00'}]},
        format='json',
    )
    assert second_sale.status_code == status.HTTP_201_CREATED
    second_item = SaleItem.objects.get(sale_id=second_sale.data['id'])

    profit = auth_client.get('/api/reports/profit-and-loss/')
    assert profit.status_code == status.HTTP_200_OK
    expected_cogs = Decimal('100.00') + Decimal(str(second_item.unit_cost))
    assert Decimal(profit.json()['cost_of_goods_sold']) == expected_cogs


def test_sales_csv_export_is_filtered_and_business_scoped(
    auth_client, other_auth_client, business, other_business, report_data
):
    response = auth_client.get(
        '/api/reports/sales-export/?date_from=2026-01-01&date_to=2026-01-31'
    )

    assert response.status_code == status.HTTP_200_OK
    assert response['Content-Type'].startswith('text/csv')
    assert 'attachment;' in response['Content-Disposition']
    rows = response.content.decode('utf-8').splitlines()
    assert rows[0] == (
        'reference,sale_date,customer,status,total_amount,paid_amount,balance_amount'
    )
    assert any('RPT-JAN-001' in row for row in rows)
    assert any('RPT-JAN-002' in row for row in rows)
    assert not any('RPT-FEB-001' in row for row in rows)

    denied = auth_client.get(
        f'/api/reports/sales-export/?business={other_business.id}'
    )
    assert denied.status_code == status.HTTP_403_FORBIDDEN

    other_rows = other_auth_client.get('/api/reports/sales-export/')
    assert other_rows.status_code == status.HTTP_200_OK
    assert len(other_rows.content.decode('utf-8').splitlines()) == 1


def test_sales_csv_export_neutralises_formula_injection(auth_client, business, report_data):
    Sale.objects.filter(business=business, reference='RPT-JAN-001').update(reference='=cmd')
    Customer.objects.filter(business=business, name='Credit Customer').update(name='@cmd')

    response = auth_client.get('/api/reports/sales-export/')

    assert response.status_code == status.HTTP_200_OK
    rows = response.content.decode('utf-8').splitlines()
    assert rows[1].startswith("'=cmd,")
    assert "'@cmd" in rows[2]
