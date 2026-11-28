from django.db import models

from apps.common.models import BusinessModel, SoftDeleteModel


class ProductCategory(SoftDeleteModel, BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='product_categories',
    )
    parent = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='children',
    )
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['business', 'name'],
                condition=models.Q(is_deleted=False),
                name='uniq_active_category_per_business',
            ),
        ]

    def __str__(self):
        return self.name


class Product(SoftDeleteModel, BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='products',
    )
    category = models.ForeignKey(
        ProductCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='products',
    )
    name = models.CharField(max_length=180)
    sku = models.CharField(max_length=64)
    barcode = models.CharField(max_length=64, blank=True)
    description = models.TextField(blank=True)
    unit = models.CharField(max_length=30, default='piece')
    selling_price = models.DecimalField(max_digits=14, decimal_places=2)
    cost_price = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    stock_quantity = models.DecimalField(max_digits=14, decimal_places=3, default='0.000')
    reorder_level = models.DecimalField(max_digits=14, decimal_places=3, default='0.000')
    track_inventory = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['business', 'sku'],
                condition=models.Q(is_deleted=False),
                name='uniq_active_sku_per_business',
            ),
            models.CheckConstraint(
                condition=models.Q(selling_price__gte=0),
                name='product_selling_price_non_negative',
            ),
            models.CheckConstraint(
                condition=models.Q(cost_price__gte=0),
                name='product_cost_price_non_negative',
            ),
            models.CheckConstraint(
                condition=models.Q(stock_quantity__gte=0),
                name='product_stock_non_negative',
            ),
        ]
        indexes = [
            models.Index(fields=['business', 'is_active']),
            models.Index(fields=['business', 'name']),
        ]

    def __str__(self):
        return self.name
