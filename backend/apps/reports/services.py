from decimal import Decimal

from django.db.models import F, Sum
from django.utils import timezone

from apps.sales.models import Payment, Sale, SaleItem


def apply_date_filter(queryset, field, date_from=None, date_to=None):
    if date_from:
        queryset = queryset.filter(**{f'{field}__gte': date_from})
    if date_to:
        queryset = queryset.filter(**{f'{field}__lte': date_to})
    return queryset


def sales_totals(sales):
    aggregates = sales.aggregate(
        total_billed=Sum('total_amount'),
        sale_discounts=Sum('discount_amount'),
        tax=Sum('tax_amount'),
    )
    total_billed = aggregates['total_billed'] or Decimal('0.00')
    sale_discounts = aggregates['sale_discounts'] or Decimal('0.00')
    tax = aggregates['tax'] or Decimal('0.00')
    item_discounts = SaleItem.objects.filter(sale__in=sales).aggregate(
        total=Sum('discount_amount')
    )['total'] or Decimal('0.00')
    gross_sales = max(total_billed + sale_discounts + item_discounts - tax, Decimal('0.00'))
    discounts = sale_discounts + item_discounts
    return {
        'sales_count': sales.count(),
        'gross_sales': gross_sales,
        'discounts': discounts,
        'item_discounts': item_discounts,
        'sale_discounts': sale_discounts,
        'tax': tax,
        'net_sales': max(gross_sales - discounts, Decimal('0.00')),
        'total_billed': total_billed,
    }


def sales_summary(business, date_from=None, date_to=None):
    sales = apply_date_filter(
        Sale.objects.filter(business=business, status='completed'),
        'sale_date',
        date_from,
        date_to,
    )
    totals = sales_totals(sales)
    paid = sales.aggregate(total=Sum('paid_amount'))['total'] or Decimal('0.00')
    refunds = apply_date_filter(
        Payment.objects.filter(
            business=business,
            payment_type='sale_refund',
            sale__status='completed',
        ),
        'payment_date',
        date_from,
        date_to,
    ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    net_received = max(paid - refunds, Decimal('0.00'))
    totals['payments_received'] = net_received
    totals['outstanding'] = max(totals['total_billed'] - net_received, Decimal('0.00'))
    return totals


def expense_summary(business, date_from=None, date_to=None):
    from apps.expenses.models import Expense

    expenses = apply_date_filter(
        Expense.objects.filter(business=business, is_deleted=False),
        'expense_date',
        date_from,
        date_to,
    )
    return {
        'expense_count': expenses.count(),
        'operating_expenses': expenses.aggregate(total=Sum('amount'))['total'] or Decimal('0.00'),
    }


def inventory_summary(business):
    from apps.products.models import Product

    products = Product.objects.filter(business=business, is_deleted=False, is_active=True)
    stock_value = sum(
        (product.stock_quantity * product.cost_price for product in products),
        Decimal('0.00'),
    )
    low_stock = [
        product
        for product in products
        if product.track_inventory and product.stock_quantity <= product.reorder_level
    ]
    return {
        'product_count': products.count(),
        'inventory_value': stock_value,
        'low_stock_count': len(low_stock),
        'low_stock_products': [
            {
                'id': str(product.id),
                'name': product.name,
                'stock': product.stock_quantity,
                'reorder_level': product.reorder_level,
            }
            for product in low_stock
        ],
    }


def dashboard(business):
    from apps.customers.models import Customer
    from apps.customers.services import customer_balance
    from apps.expenses.models import Expense
    from apps.products.models import Product

    now = timezone.now()
    today = now.date()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    today_sales = Sale.objects.filter(
        business=business, status='completed', sale_date__date=today
    ).aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
    month_sales = Sale.objects.filter(
        business=business, status='completed', sale_date__gte=month_start
    ).aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
    month_expenses = expense_summary(business, date_from=month_start)['operating_expenses']
    pl = profit_and_loss(business, date_from=month_start)
    outstanding_customer_debt = sum(
        (customer_balance(c) for c in Customer.objects.filter(business=business, is_deleted=False)),
        Decimal('0.00'),
    )
    products = Product.objects.filter(business=business, is_deleted=False, is_active=True)
    inventory_valuation = sum((p.stock_quantity * p.cost_price for p in products), Decimal('0.00'))
    low_stock_count = sum(
        1 for p in products if p.track_inventory and p.stock_quantity <= p.reorder_level
    )

    recent_sales = Sale.objects.filter(business=business).order_by('-sale_date')[:5]
    recent_payments = Payment.objects.filter(business=business).order_by('-payment_date')[:5]
    recent_expenses = Expense.objects.filter(business=business, is_deleted=False).order_by('-expense_date')[:5]
    recent_transactions = [
        *[
            {
                'type': 'sale',
                'id': str(s.id),
                'reference': s.reference,
                'date': s.sale_date,
                'amount': s.total_amount,
                'status': s.status,
            }
            for s in recent_sales
        ],
        *[
            {
                'type': 'payment',
                'id': str(p.id),
                'reference': p.reference,
                'date': p.payment_date,
                'amount': p.amount,
                'payment_type': p.payment_type,
            }
            for p in recent_payments
        ],
        *[
            {
                'type': 'expense',
                'id': str(e.id),
                'reference': e.reference,
                'description': e.description,
                'date': e.expense_date,
                'amount': e.amount,
            }
            for e in recent_expenses
        ],
    ]
    recent_transactions.sort(key=lambda item: item['date'], reverse=True)

    return {
        'today_sales': today_sales,
        'month_sales': month_sales,
        'month_expenses': month_expenses,
        'gross_profit': pl['gross_profit'],
        'operating_profit': pl['operating_profit'],
        'outstanding_customer_debt': outstanding_customer_debt,
        'inventory_valuation': inventory_valuation,
        'low_stock_count': low_stock_count,
        'recent_transactions': recent_transactions[:10],
    }


def customer_debt_report(business):
    from apps.customers.models import Customer
    from apps.customers.services import customer_balance

    rows = []
    for customer in Customer.objects.filter(business=business, is_deleted=False):
        balance = customer_balance(customer)
        if balance > 0:
            rows.append({'customer_id': str(customer.id), 'customer': customer.name, 'balance': balance})
    return {'customers_with_debt': len(rows), 'total_outstanding': sum((row['balance'] for row in rows), Decimal('0.00')), 'rows': rows}


def profit_and_loss(business, date_from=None, date_to=None):
    sales = apply_date_filter(
        Sale.objects.filter(business=business, status='completed'),
        'sale_date',
        date_from,
        date_to,
    )
    item_totals = SaleItem.objects.filter(sale__in=sales).aggregate(
        cogs=Sum(F('quantity') * F('unit_cost')),
        returned_cogs=Sum(F('returned_quantity') * F('unit_cost')),
    )
    cogs = (item_totals['cogs'] or Decimal('0.00')) - (item_totals['returned_cogs'] or Decimal('0.00'))
    totals = sales_totals(sales)
    revenue = totals['net_sales']
    gross_profit = revenue - cogs
    operating_expenses = expense_summary(business, date_from, date_to)['operating_expenses']

    payments = apply_date_filter(
        Payment.objects.filter(business=business),
        'payment_date',
        date_from,
        date_to,
    )
    owner_contributions = payments.filter(payment_type='owner_contribution').aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    owner_withdrawals = payments.filter(payment_type='owner_withdrawal').aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

    return {
        'gross_sales': totals['gross_sales'],
        'discounts': totals['discounts'],
        'tax': totals['tax'],
        'total_billed': totals['total_billed'],
        'revenue': revenue,
        'cost_of_goods_sold': cogs,
        'gross_profit': gross_profit,
        'operating_expenses': operating_expenses,
        'operating_profit': gross_profit - operating_expenses,
        'owner_contributions': owner_contributions,
        'owner_withdrawals': owner_withdrawals,
    }
