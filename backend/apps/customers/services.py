from decimal import Decimal

from django.db.models import Sum

from apps.sales.models import Payment, Sale
from apps.sales.services import record_payment


def customer_balance(customer):
    sales_total = Sale.objects.filter(
        business=customer.business,
        customer=customer,
        status='completed',
    ).aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')

    payments_in = Payment.objects.filter(
        business=customer.business,
        customer=customer,
        payment_type__in=['sale_payment', 'customer_credit_repayment'],
    ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    refunds = Payment.objects.filter(
        business=customer.business,
        customer=customer,
        payment_type='sale_refund',
    ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

    balance = sales_total - payments_in + refunds
    return balance if balance > 0 else Decimal('0.00')


def customer_transaction_history(customer):
    sales = Sale.objects.filter(customer=customer, status='completed').select_related('customer')
    payments = Payment.objects.filter(customer=customer).select_related('sale')
    return {'sales': sales, 'payments': payments}


def record_debt_repayment(customer, amount, **kwargs):
    return record_payment(
        customer.business,
        'customer_credit_repayment',
        amount,
        customer=customer,
        **kwargs,
    )
