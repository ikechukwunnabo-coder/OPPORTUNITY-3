from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.accounts.models import User
from apps.businesses.models import (
    Business,
    BusinessMembership,
    BusinessSettings,
    SubscriptionPlan,
    SubscriptionRecord,
)
from apps.customers.models import Customer
from apps.expenses.models import Expense
from apps.products.models import Product
from apps.sales.models import Sale, SaleItem

PREFIX = 'PERF'
OWNER_EMAIL = 'perf-benchmark@smartbiz.local'
BUSINESS_SLUG = 'perf-benchmark'


class Command(BaseCommand):
    help = 'Seed a large, clearly labelled dataset for local performance testing. Never use in production.'

    def add_arguments(self, parser):
        parser.add_argument('--force', action='store_true')
        parser.add_argument('--products', type=int, default=2000)
        parser.add_argument('--customers', type=int, default=500)
        parser.add_argument('--sales', type=int, default=1000)
        parser.add_argument('--expenses', type=int, default=300)
        parser.add_argument('--run-id', default='perf')

    def handle(self, *args, **options):
        if not options['force']:
            raise CommandError('Pass --force to confirm performance data seeding.')
        if settings.IS_PRODUCTION:
            raise CommandError('Performance data seeding is disabled in production.')

        for name in ('products', 'customers', 'sales', 'expenses'):
            if options[name] < 0 or options[name] > 50000:
                raise CommandError(f'--{name} must be between 0 and 50000.')

        owner, _ = User.objects.get_or_create(
            email=OWNER_EMAIL,
            defaults={'username': 'perf-benchmark', 'email_verified': True},
        )
        business, _ = Business.objects.get_or_create(
            slug=BUSINESS_SLUG,
            defaults={
                'owner': owner,
                'name': 'Performance Benchmark (local only)',
                'business_type': 'Benchmark',
                'currency': 'NGN',
                'timezone': 'Africa/Lagos',
            },
        )
        BusinessMembership.objects.get_or_create(
            business=business, user=owner, defaults={'role': 'owner'}
        )
        BusinessSettings.objects.get_or_create(business=business)
        plan, _ = SubscriptionPlan.objects.get_or_create(
            code='starter', defaults={'name': 'Starter'}
        )
        SubscriptionRecord.objects.get_or_create(
            business=business,
            plan=plan,
            defaults={
                'status': 'active',
                'starts_at': timezone.now(),
                'expires_at': timezone.now() + timedelta(days=3650),
                'external_reference': f'{PREFIX}-BENCHMARK',
            },
        )

        run_id = options['run-id'].replace(' ', '-')[:20]
        now = timezone.now()
        product_start = Product.objects.filter(
            business=business, sku__startswith=f'{PREFIX}-{run_id}-P'
        ).count()
        customer_start = Customer.objects.filter(
            business=business, phone__startswith='+2348010'
        ).count()
        sale_start = Sale.objects.filter(
            business=business, reference__startswith=f'{PREFIX}-{run_id}-S'
        ).count()
        expense_start = Expense.objects.filter(
            business=business, reference__startswith=f'{PREFIX}-{run_id}-E'
        ).count()

        products = Product.objects.bulk_create(
            [
                Product(
                    business=business,
                    name=f'{PREFIX} product {index:06d}',
                    sku=f'{PREFIX}-{run_id}-P{index:06d}',
                    unit='piece',
                    selling_price=Decimal('1500.00'),
                    cost_price=Decimal('900.00'),
                    stock_quantity=Decimal('500.000'),
                    reorder_level=Decimal('20.000'),
                    track_inventory=True,
                )
                for index in range(product_start, product_start + options['products'])
            ],
            batch_size=500,
        )
        customers = Customer.objects.bulk_create(
            [
                Customer(
                    business=business,
                    name=f'{PREFIX} customer {index:06d}',
                    phone=f'+2348010{index:06d}',
                    credit_limit=Decimal('100000.00'),
                )
                for index in range(customer_start, customer_start + options['customers'])
            ],
            batch_size=500,
        )

        sales = Sale.objects.bulk_create(
            [
                Sale(
                    business=business,
                    customer=customers[index % len(customers)] if customers else None,
                    reference=f'{PREFIX}-{run_id}-S{index:06d}',
                    sale_date=now - timedelta(minutes=index),
                    total_amount=Decimal('1500.00'),
                    paid_amount=Decimal('1500.00'),
                    created_by=owner,
                )
                for index in range(sale_start, sale_start + options['sales'])
            ],
            batch_size=500,
        )
        if products:
            SaleItem.objects.bulk_create(
                [
                    SaleItem(
                        sale=sale,
                        product=products[index % len(products)],
                        product_name=products[index % len(products)].name,
                        quantity=Decimal('1.000'),
                        unit_price=Decimal('1500.00'),
                        unit_cost=Decimal('900.00'),
                        line_total=Decimal('1500.00'),
                    )
                    for index, sale in enumerate(sales)
                ],
                batch_size=500,
            )
        expenses = Expense.objects.bulk_create(
            [
                Expense(
                    business=business,
                    description=f'{PREFIX} expense {index:06d}',
                    amount=Decimal('250.00'),
                    expense_date=now - timedelta(hours=index),
                    payment_method='cash',
                    reference=f'{PREFIX}-{run_id}-E{index:06d}',
                    recorded_by=owner,
                )
                for index in range(expense_start, expense_start + options['expenses'])
            ],
            batch_size=500,
        )

        self.stdout.write(
            f'Performance dataset ready for {business.slug}: '
            f'{len(products)} products, {len(customers)} customers, '
            f'{len(sales)} sales, {len(expenses)} expenses.'
        )
