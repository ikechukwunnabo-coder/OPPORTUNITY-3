from django.db import models

from apps.common.models import BusinessModel, SoftDeleteModel


class Customer(SoftDeleteModel, BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='customers',
    )
    name = models.CharField(max_length=180)
    phone = models.CharField(max_length=30)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    credit_limit = models.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['business', 'phone'],
                condition=models.Q(is_deleted=False),
                name='uniq_active_customer_phone_per_business',
            ),
        ]
        indexes = [
            models.Index(fields=['business', 'name']),
        ]

    def __str__(self):
        return self.name
