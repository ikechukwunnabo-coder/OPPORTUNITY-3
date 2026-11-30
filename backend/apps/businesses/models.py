from django.conf import settings
from django.db import models

from apps.common.models import BusinessModel, TimeStampedModel, UUIDModel
from apps.common.services import DEFAULT_BRAND_ACCENT, DEFAULT_BRAND_PRIMARY


class Business(UUIDModel, TimeStampedModel):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='owned_businesses',
    )
    name = models.CharField(max_length=180)
    slug = models.SlugField(max_length=180, unique=True)
    business_type = models.CharField(max_length=80, blank=True)
    registration_number = models.CharField(max_length=80, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    address = models.TextField(blank=True)
    currency = models.CharField(max_length=3, default='NGN')
    timezone = models.CharField(max_length=64, default='Africa/Lagos')
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ['name']
        indexes = [models.Index(fields=['owner', 'is_active'])]

    def __str__(self):
        return self.name


class BusinessSettings(BusinessModel):
    business = models.OneToOneField(
        Business,
        on_delete=models.CASCADE,
        related_name='settings',
    )
    low_stock_threshold = models.DecimalField(max_digits=12, decimal_places=3, default='10.000')
    tax_enabled = models.BooleanField(default=False)
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default='0.00')
    receipt_footer = models.TextField(blank=True)
    invoice_prefix = models.CharField(max_length=12, default='INV')
    brand_primary_color = models.CharField(max_length=7, default=DEFAULT_BRAND_PRIMARY)
    brand_accent_color = models.CharField(max_length=7, default=DEFAULT_BRAND_ACCENT)

    def __str__(self):
        return f'Settings for {self.business.name}'


class BusinessMembership(BusinessModel):
    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name='memberships',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='business_memberships',
    )
    ROLE_CHOICES = [
        ('owner', 'Owner'),
        ('admin', 'Admin'),
        ('manager', 'Manager'),
        ('cashier', 'Cashier'),
        ('accountant', 'Accountant'),
        ('viewer', 'Viewer'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='viewer')
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['business', 'user'], name='uniq_business_member'),
        ]
        indexes = [models.Index(fields=['user', 'is_active'])]

    def __str__(self):
        return f'{self.user.email} at {self.business.name}'


class SubscriptionPlan(UUIDModel, TimeStampedModel):
    code = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    monthly_price = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    annual_price = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    currency = models.CharField(max_length=3, default='NGN')
    max_users = models.PositiveIntegerField(default=1)
    max_products = models.PositiveIntegerField(default=100)
    features = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    def __str__(self):
        return self.name


class SubscriptionRecord(BusinessModel):
    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name='subscriptions',
    )
    plan = models.ForeignKey(
        SubscriptionPlan,
        on_delete=models.PROTECT,
        related_name='records',
    )
    STATUS_CHOICES = [
        ('trial', 'Trial'),
        ('active', 'Active'),
        ('past_due', 'Past due'),
        ('cancelled', 'Cancelled'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='trial')
    starts_at = models.DateTimeField()
    expires_at = models.DateTimeField(null=True, blank=True)
    external_reference = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ['-starts_at']
        indexes = [models.Index(fields=['business', 'status'])]

    def __str__(self):
        return f'{self.business.name} - {self.plan.name}'
