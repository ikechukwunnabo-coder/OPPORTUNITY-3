from django.conf import settings
from django.db import models

from apps.common.models import BusinessModel, TimeStampedModel, UUIDModel


class InventoryMovement(BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='inventory_movements',
    )
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.PROTECT,
        related_name='inventory_movements',
    )
    MOVEMENT_TYPE_CHOICES = [
        ('opening', 'Opening stock'),
        ('purchase', 'Stock purchase'),
        ('sale', 'Sale'),
        ('return', 'Return'),
        ('adjustment', 'Adjustment'),
        ('damage', 'Damaged goods'),
        ('correction', 'Stock correction'),
    ]
    movement_type = models.CharField(max_length=20, choices=MOVEMENT_TYPE_CHOICES, db_index=True)
    quantity = models.DecimalField(max_digits=14, decimal_places=3)
    unit_cost = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    reference = models.CharField(max_length=80, blank=True)
    idempotency_key = models.CharField(max_length=80, blank=True)
    sale = models.ForeignKey(
        'sales.Sale',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_movements',
    )
    purchase = models.ForeignKey(
        'purchases.Purchase',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_movements',
    )
    adjustment = models.ForeignKey(
        'InventoryAdjustment',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_movements',
    )
    movement_date = models.DateTimeField(db_index=True)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_movements',
    )
    note = models.TextField(blank=True)

    class Meta:
        ordering = ['-movement_date']
        constraints = [
            models.UniqueConstraint(
                fields=['business', 'idempotency_key'],
                condition=~models.Q(idempotency_key=''),
                name='uniq_inventory_idempotency_per_business',
            ),
            models.CheckConstraint(condition=models.Q(unit_cost__gte=0), name='movement_unit_cost_non_negative'),
        ]
        indexes = [
            models.Index(fields=['business', 'product']),
            models.Index(fields=['business', 'movement_type']),
        ]

    def __str__(self):
        return f'{self.movement_type}: {self.quantity}'


class InventoryAdjustment(UUIDModel, TimeStampedModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='inventory_adjustments',
    )
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.PROTECT,
        related_name='inventory_adjustments',
    )
    ADJUSTMENT_TYPE_CHOICES = [
        ('stock_count', 'Stock count'),
        ('damage', 'Damaged goods'),
        ('correction', 'Stock correction'),
    ]
    adjustment_type = models.CharField(max_length=20, choices=ADJUSTMENT_TYPE_CHOICES)
    quantity_delta = models.DecimalField(max_digits=14, decimal_places=3)
    reason = models.TextField()
    STATUS_CHOICES = [('draft', 'Draft'), ('applied', 'Applied')]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft', db_index=True)
    applied_at = models.DateTimeField(null=True, blank=True)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_adjustments',
    )

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['business', 'status']),
            models.Index(fields=['business', 'product']),
        ]

    def __str__(self):
        return f'{self.adjustment_type}: {self.quantity_delta}'
