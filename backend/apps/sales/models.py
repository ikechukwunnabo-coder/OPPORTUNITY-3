from decimal import Decimal

from django.conf import settings
from django.db import models

from apps.common.models import BusinessModel, TimeStampedModel, UUIDModel


class Sale(BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='sales',
    )
    customer = models.ForeignKey(
        'customers.Customer',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sales',
    )
    reference = models.CharField(max_length=40)
    idempotency_key = models.CharField(max_length=80, blank=True)
    sale_date = models.DateTimeField(db_index=True)
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('completed', 'Completed'),
        ('voided', 'Voided'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='completed', db_index=True)
    currency = models.CharField(max_length=3, default='NGN')
    subtotal_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    discount_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    tax_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    paid_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_sales',
    )
    voided_at = models.DateTimeField(null=True, blank=True)
    void_reason = models.TextField(blank=True)

    class Meta:
        ordering = ['-sale_date']
        constraints = [
            models.UniqueConstraint(fields=['business', 'reference'], name='uniq_sale_reference_per_business'),
            models.UniqueConstraint(
                fields=['business', 'idempotency_key'],
                condition=~models.Q(idempotency_key=''),
                name='uniq_sale_idempotency_per_business',
            ),
            models.CheckConstraint(condition=models.Q(total_amount__gte=0), name='sale_total_non_negative'),
            models.CheckConstraint(condition=models.Q(paid_amount__gte=0), name='sale_paid_non_negative'),
            models.CheckConstraint(
                condition=models.Q(paid_amount__lte=models.F('total_amount')),
                name='sale_paid_not_exceed_total',
            ),
        ]
        indexes = [
            models.Index(fields=['business', 'sale_date']),
            models.Index(fields=['business', 'status']),
        ]

    def __str__(self):
        return self.reference

    @property
    def balance_amount(self):
        return max(self.total_amount - Decimal(str(self.paid_amount)), Decimal('0.00'))


class SaleItem(UUIDModel, TimeStampedModel):
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.PROTECT,
        related_name='sale_items',
    )
    product_name = models.CharField(max_length=180)
    quantity = models.DecimalField(max_digits=14, decimal_places=3)
    returned_quantity = models.DecimalField(max_digits=14, decimal_places=3, default='0.000')
    unit_price = models.DecimalField(max_digits=14, decimal_places=2)
    unit_cost = models.DecimalField(max_digits=14, decimal_places=2)
    discount_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    line_total = models.DecimalField(max_digits=14, decimal_places=2)

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.CheckConstraint(condition=models.Q(quantity__gt=0), name='sale_item_quantity_positive'),
            models.CheckConstraint(condition=models.Q(returned_quantity__gte=0), name='sale_item_returned_qty_non_negative'),
            models.CheckConstraint(condition=models.Q(returned_quantity__lte=models.F('quantity')), name='sale_item_returned_qty_lte_quantity'),
            models.CheckConstraint(condition=models.Q(unit_price__gte=0), name='sale_item_price_non_negative'),
            models.CheckConstraint(condition=models.Q(unit_cost__gte=0), name='sale_item_cost_non_negative'),
        ]

    def __str__(self):
        return f'{self.product_name} on {self.sale.reference}'


class Payment(BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='payments',
    )
    sale = models.ForeignKey(
        Sale,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='payments',
    )
    purchase = models.ForeignKey(
        'purchases.Purchase',
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='payments',
    )
    customer = models.ForeignKey(
        'customers.Customer',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )
    supplier = models.ForeignKey(
        'suppliers.Supplier',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )
    PAYMENT_TYPE_CHOICES = [
        ('sale_payment', 'Sale payment'),
        ('customer_credit_repayment', 'Customer credit repayment'),
        ('supplier_payment', 'Supplier payment'),
        ('owner_contribution', 'Owner contribution'),
        ('owner_withdrawal', 'Owner withdrawal'),
        ('sale_refund', 'Sale refund'),
    ]
    payment_type = models.CharField(max_length=32, choices=PAYMENT_TYPE_CHOICES)
    DIRECTION_CHOICES = [('in', 'Money in'), ('out', 'Money out')]
    direction = models.CharField(max_length=3, choices=DIRECTION_CHOICES)
    METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('bank_transfer', 'Bank transfer'),
        ('pos', 'POS'),
        ('other', 'Other'),
    ]
    method = models.CharField(max_length=20, choices=METHOD_CHOICES, default='cash')
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    currency = models.CharField(max_length=3, default='NGN')
    reference = models.CharField(max_length=80, blank=True)
    idempotency_key = models.CharField(max_length=80, blank=True)
    payment_date = models.DateTimeField(db_index=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='recorded_payments',
    )

    class Meta:
        ordering = ['-payment_date']
        constraints = [
            models.UniqueConstraint(
                fields=['business', 'idempotency_key'],
                condition=~models.Q(idempotency_key=''),
                name='uniq_payment_idempotency_per_business',
            ),
            models.CheckConstraint(condition=models.Q(amount__gt=0), name='payment_amount_positive'),
        ]
        indexes = [
            models.Index(fields=['business', 'payment_type']),
            models.Index(fields=['business', 'payment_date']),
        ]

    def __str__(self):
        return f'{self.payment_type} - {self.amount}'
