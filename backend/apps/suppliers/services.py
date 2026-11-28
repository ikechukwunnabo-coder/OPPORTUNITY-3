from decimal import Decimal

from django.db.models import Sum

from apps.purchases.models import Purchase
from apps.sales.models import Payment


def supplier_balance(supplier):
    purchases_total = Purchase.objects.filter(
        business=supplier.business,
        supplier=supplier,
        status='completed',
    ).aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')

    payments = Payment.objects.filter(
        business=supplier.business,
        supplier=supplier,
        payment_type='supplier_payment',
    ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

    balance = purchases_total - payments
    return balance if balance > 0 else Decimal('0.00')


def supplier_purchase_history(supplier):
    return Purchase.objects.filter(supplier=supplier).select_related('supplier')
