from django.db import models

from apps.common.models import BusinessModel, SoftDeleteModel


class Supplier(SoftDeleteModel, BusinessModel):
    business = models.ForeignKey(
        'businesses.Business',
        on_delete=models.CASCADE,
        related_name='suppliers',
    )
    name = models.CharField(max_length=180)
    contact_name = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=30)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    payment_terms = models.CharField(max_length=120, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['business', 'phone'],
                condition=models.Q(is_deleted=False),
                name='uniq_active_supplier_phone_per_business',
            ),
        ]
        indexes = [
            models.Index(fields=['business', 'name']),
        ]

    def __str__(self):
        return self.name
