from decimal import Decimal

from django.conf import settings
from django.db import models

from apps.common.models import BusinessModel, TimeStampedModel, UUIDModel


class Purchase(BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='purchases',
    )
    supplier = models.ForeignKey(
        'suppliers.Supplier',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='purchases',
    )
    reference = models.CharField(max_length=40)
    purchase_date = models.DateTimeField(db_index=True)
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('completed', 'Completed'),
        ('voided', 'Voided'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='completed', db_index=True)
    currency = models.CharField(max_length=3, default='NGN')
    subtotal_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    tax_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_purchases',
    )
    voided_at = models.DateTimeField(null=True, blank=True)
    void_reason = models.TextField(blank=True)

    class Meta:
        ordering = ['-purchase_date']
        constraints = [
            models.UniqueConstraint(fields=['business', 'reference'], name='uniq_purchase_reference_per_business'),
            models.CheckConstraint(condition=models.Q(total_amount__gte=0), name='purchase_total_non_negative'),
        ]
        indexes = [
            models.Index(fields=['business', 'purchase_date']),
            models.Index(fields=['business', 'status']),
        ]

    def __str__(self):
        return self.reference

    @property
    def balance_amount(self):
        return max(self.total_amount - Decimal(str(self.amount_paid)), Decimal('0.00'))


class PurchaseItem(UUIDModel, TimeStampedModel):
    purchase = models.ForeignKey(Purchase, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.PROTECT,
        related_name='purchase_items',
    )
    product_name = models.CharField(max_length=180)
    quantity = models.DecimalField(max_digits=14, decimal_places=3)
    unit_cost = models.DecimalField(max_digits=14, decimal_places=2)
    line_total = models.DecimalField(max_digits=14, decimal_places=2)

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.CheckConstraint(condition=models.Q(quantity__gt=0), name='purchase_item_quantity_positive'),
            models.CheckConstraint(condition=models.Q(unit_cost__gte=0), name='purchase_item_cost_non_negative'),
        ]

    def __str__(self):
        return f'{self.product_name} on {self.purchase.reference}'
