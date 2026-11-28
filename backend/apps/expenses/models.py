from django.conf import settings
from django.db import models

from apps.common.models import BusinessModel, SoftDeleteModel


class ExpenseCategory(SoftDeleteModel, BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='expense_categories',
    )
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['business', 'name'],
                condition=models.Q(is_deleted=False),
                name='uniq_active_expense_category_per_business',
            ),
        ]

    def __str__(self):
        return self.name


class Expense(SoftDeleteModel, BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='expenses',
    )
    category = models.ForeignKey(
        ExpenseCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='expenses',
    )
    description = models.CharField(max_length=180)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    currency = models.CharField(max_length=3, default='NGN')
    expense_date = models.DateTimeField(db_index=True)
    payment_method = models.CharField(max_length=20, default='cash')
    reference = models.CharField(max_length=80, blank=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='recorded_expenses',
    )

    class Meta:
        ordering = ['-expense_date']
        constraints = [
            models.CheckConstraint(condition=models.Q(amount__gt=0), name='expense_amount_positive'),
        ]
        indexes = [
            models.Index(fields=['business', 'expense_date']),
            models.Index(fields=['business', 'category']),
        ]

    def __str__(self):
        return self.description
