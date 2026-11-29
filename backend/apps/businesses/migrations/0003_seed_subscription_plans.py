from datetime import timedelta

from django.db import migrations
from django.utils import timezone


PLANS = [
    {
        'code': 'starter',
        'name': 'Starter',
        'description': 'Essentials for a single shop or stall.',
        'monthly_price': '0.00',
        'annual_price': '0.00',
        'max_users': 1,
        'max_products': 100,
        'features': ['Sales and receipts', 'Stock tracking', 'Basic reports'],
    },
    {
        'code': 'growth',
        'name': 'Growth',
        'description': 'For growing teams with more stock and reporting needs.',
        'monthly_price': '3500.00',
        'annual_price': '35000.00',
        'max_users': 5,
        'max_products': 1000,
        'features': ['Everything in Starter', 'Multiple team members', 'Advanced reports', 'CSV exports'],
    },
    {
        'code': 'pro',
        'name': 'Pro',
        'description': 'For multi-branch businesses that need higher limits.',
        'monthly_price': '9500.00',
        'annual_price': '95000.00',
        'max_users': 20,
        'max_products': 10000,
        'features': ['Everything in Growth', 'Multiple businesses', 'Priority support'],
    },
]


def seed_plans_and_expiry(apps, schema_editor):
    plan_model = apps.get_model('businesses', 'SubscriptionPlan')
    for plan in PLANS:
        defaults = dict(plan)
        code = defaults.pop('code')
        defaults.setdefault('currency', 'NGN')
        defaults.setdefault('is_active', True)
        defaults.setdefault('features', [])
        plan_model.objects.get_or_create(code=code, defaults=defaults)

    record_model = apps.get_model('businesses', 'SubscriptionRecord')
    record_model.objects.filter(expires_at__isnull=True).update(
        expires_at=timezone.now() + timedelta(days=14)
    )


class Migration(migrations.Migration):

    dependencies = [
        ('businesses', '0002_businessmembership_accountant_role'),
    ]

    operations = [
        migrations.RunPython(seed_plans_and_expiry, migrations.RunPython.noop),
    ]
