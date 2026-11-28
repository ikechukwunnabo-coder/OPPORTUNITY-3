from decimal import Decimal

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from django.utils.timezone import timedelta

from apps.accounts.models import User
from apps.audit.models import AuditLog
from apps.businesses.models import (
    Business,
    BusinessMembership,
    BusinessSettings,
    SubscriptionPlan,
    SubscriptionRecord,
)
from apps.common.services import log_action
from apps.customers.models import Customer
from apps.expenses.models import Expense, ExpenseCategory
from apps.inventory.models import InventoryAdjustment, InventoryMovement
from apps.inventory.services import apply_adjustment, apply_movement
from apps.products.models import Product, ProductCategory
from apps.purchases.models import Purchase
from apps.purchases.services import create_purchase
from apps.sales.models import Payment, Sale
from apps.sales.services import create_sale
from apps.suppliers.models import Supplier
from apps.synchronization.models import SyncOperation

SAMPLE_BUSINESS_SLUG = 'smartbiz-sample-fashion-store'
SAMPLE_EMAIL = 'sample.owner@smartbiz.local'
SAMPLE_USERNAME = 'smartbiz-sample-owner'
SAMPLE_PASSWORD = 'SamplePass123!'
SAMPLE_PLAN_CODE = 'sample-trial'


class Command(BaseCommand):
    help = 'Seed clearly labelled local development sample data. Never use in production.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Confirm that sample data is being seeded into a local development database.',
        )
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Remove existing SMARTBIZ sample records before seeding.',
        )

    def handle(self, *args, **options):
        if not options['force']:
            raise CommandError('Pass --force to confirm local development sample seeding.')
        if not settings.DEBUG:
            raise CommandError('Sample data may only be seeded when DEBUG is enabled.')

        existing_business = Business.objects.filter(slug=SAMPLE_BUSINESS_SLUG).first()
        if options['clear'] and existing_business:
            self.clear_sample_data(existing_business)

        user, _ = User.objects.get_or_create(
            email=SAMPLE_EMAIL,
            defaults={
                'username': SAMPLE_USERNAME,
                'email_verified': True,
                'first_name': 'Sample',
                'last_name': 'Owner',
            },
        )
        user.set_password(SAMPLE_PASSWORD)
        user.email_verified = True
        user.save(update_fields=['password', 'email_verified', 'updated_at'])

        business, _ = Business.objects.get_or_create(
            slug=SAMPLE_BUSINESS_SLUG,
            defaults={
                'owner': user,
                'name': 'SMARTBIZ Sample Fashion Store',
                'business_type': 'Fashion and cosmetics',
                'registration_number': 'SAMPLE-REG-001',
                'email': 'sample@smartbiz.local',
                'phone': '+2348000000001',
                'address': '12 Sample Street, Lagos',
                'currency': 'NGN',
                'timezone': 'Africa/Lagos',
                'is_active': True,
            },
        )
        BusinessMembership.objects.get_or_create(
            business=business,
            user=user,
            defaults={'role': 'owner', 'is_active': True},
        )
        BusinessSettings.objects.get_or_create(
            business=business,
            defaults={'low_stock_threshold': Decimal('10.000'), 'invoice_prefix': 'SMP'},
        )

        plan, _ = SubscriptionPlan.objects.get_or_create(
            code=SAMPLE_PLAN_CODE,
            defaults={
                'name': 'Sample Trial',
                'description': 'Clearly labelled sample plan for local development.',
                'currency': 'NGN',
                'max_users': 5,
                'max_products': 500,
                'features': ['Sample data only'],
                'is_active': True,
            },
        )
        if not SubscriptionRecord.objects.filter(business=business, plan=plan).exists():
            SubscriptionRecord.objects.create(
                business=business,
                plan=plan,
                status='trial',
                starts_at=timezone.now(),
                expires_at=timezone.now() + timedelta(days=30),
                external_reference='SAMPLE-SUB-001',
            )

        category, _ = ProductCategory.objects.get_or_create(
            business=business,
            name='Sample Apparel',
            defaults={'description': 'Sample category for local development only.'},
        )

        dress, _ = Product.objects.get_or_create(
            business=business,
            sku='SAMPLE-DRESS-001',
            defaults={
                'category': category,
                'name': 'Sample Ankara Dress',
                'barcode': 'SAMPLE-BARCODE-001',
                'description': 'Clearly labelled sample product.',
                'unit': 'piece',
                'selling_price': Decimal('18500.00'),
                'cost_price': Decimal('9200.00'),
                'stock_quantity': Decimal('0.000'),
                'reorder_level': Decimal('10.000'),
                'track_inventory': True,
                'is_active': True,
            },
        )
        handbag, _ = Product.objects.get_or_create(
            business=business,
            sku='SAMPLE-BAG-001',
            defaults={
                'category': category,
                'name': 'Sample Leather Handbag',
                'barcode': 'SAMPLE-BARCODE-002',
                'description': 'Clearly labelled sample product.',
                'unit': 'piece',
                'selling_price': Decimal('24500.00'),
                'cost_price': Decimal('13000.00'),
                'stock_quantity': Decimal('0.000'),
                'reorder_level': Decimal('5.000'),
                'track_inventory': True,
                'is_active': True,
            },
        )

        apply_movement(
            dress,
            'opening',
            Decimal('40.000'),
            Decimal('9200.00'),
            business=business,
            performed_by=user,
            reference='SAMPLE-OPEN-001',
            idempotency_key='sample-open-001',
            note='Sample opening stock',
        )
        apply_movement(
            handbag,
            'opening',
            Decimal('20.000'),
            Decimal('13000.00'),
            business=business,
            performed_by=user,
            reference='SAMPLE-OPEN-002',
            idempotency_key='sample-open-002',
            note='Sample opening stock',
        )

        customer, _ = Customer.objects.get_or_create(
            business=business,
            phone='+2348000000010',
            defaults={
                'name': 'Sample Customer',
                'email': 'sample.customer@smartbiz.local',
                'address': '10 Sample Avenue, Lagos',
                'credit_limit': Decimal('100000.00'),
                'is_active': True,
            },
        )
        supplier, _ = Supplier.objects.get_or_create(
            business=business,
            phone='+2348000000020',
            defaults={
                'name': 'Sample Supplier',
                'contact_name': 'Sample Contact',
                'email': 'sample.supplier@smartbiz.local',
                'address': '20 Sample Road, Lagos',
                'payment_terms': 'Sample terms',
                'is_active': True,
            },
        )

        if not Purchase.objects.filter(business=business, reference='SAMPLE-PUR-0001').exists():
            create_purchase(
                business,
                supplier,
                timezone.now() - timedelta(days=2),
                [
                    {'product': dress.id, 'quantity': Decimal('10.000'), 'unit_cost': Decimal('9500.00')},
                    {'product': handbag.id, 'quantity': Decimal('10.000'), 'unit_cost': Decimal('13000.00')},
                ],
                payments=[{'amount': Decimal('50000.00'), 'method': 'bank_transfer'}],
                currency='NGN',
                notes='Sample purchase for local development.',
                created_by=user,
                reference='SAMPLE-PUR-0001',
            )

        if not Sale.objects.filter(business=business, reference='SAMPLE-SALE-0001').exists():
            create_sale(
                business,
                customer,
                timezone.now() - timedelta(days=1),
                [
                    {'product': dress.id, 'quantity': Decimal('5.000'), 'unit_price': Decimal('18500.00')},
                    {'product': handbag.id, 'quantity': Decimal('2.000'), 'unit_price': Decimal('24500.00')},
                ],
                payments=[{'amount': Decimal('50000.00'), 'method': 'pos'}],
                currency='NGN',
                notes='Sample credit sale for local development.',
                created_by=user,
                reference='SAMPLE-SALE-0001',
            )

        expense_category, _ = ExpenseCategory.objects.get_or_create(
            business=business,
            name='Sample Transport',
            defaults={'description': 'Sample expense category for local development only.'},
        )
        Expense.objects.get_or_create(
            business=business,
            reference='SAMPLE-EXP-0001',
            defaults={
                'category': expense_category,
                'description': 'Sample delivery transport',
                'amount': Decimal('2500.00'),
                'currency': 'NGN',
                'expense_date': timezone.now() - timedelta(days=1),
                'payment_method': 'cash',
                'recorded_by': user,
            },
        )

        adjustment, created = InventoryAdjustment.objects.get_or_create(
            business=business,
            product=dress,
            adjustment_type='damage',
            quantity_delta=Decimal('-1.000'),
            reason='Sample damaged goods for local development.',
            defaults={'status': 'draft', 'performed_by': user},
        )
        if created or adjustment.status != 'applied':
            apply_adjustment(adjustment, performed_by=user)

        SyncOperation.objects.get_or_create(
            idempotency_key='sample-sync-001',
            defaults={
                'business': business,
                'entity_type': 'product',
                'entity_id': dress.id,
                'operation': 'create',
                'payload': {'name': dress.name, 'sku': dress.sku, 'sample': True},
                'status': 'synced',
                'synced_at': timezone.now(),
            },
        )

        if not AuditLog.objects.filter(business=business, action='sample_data_seeded').exists():
            log_action(
                business,
                user,
                'sample_data_seeded',
                'business',
                business.id,
                {'source': 'seed_sample_data', 'label': 'SAMPLE DATA ONLY'},
            )

        self.stdout.write(self.style.WARNING('SAMPLE DATA ONLY - do not use for production sales.'))
        self.stdout.write(f'Sample business: {business.name} ({business.slug})')
        self.stdout.write(f'Sample login: {SAMPLE_EMAIL} / {SAMPLE_PASSWORD}')
        self.stdout.write(self.style.SUCCESS('Sample development data is ready.'))

    def clear_sample_data(self, business):
        AuditLog.objects.filter(business=business).delete()
        SyncOperation.objects.filter(business=business).delete()
        Payment.objects.filter(business=business).delete()
        InventoryMovement.objects.filter(business=business).delete()
        InventoryAdjustment.objects.filter(business=business).delete()
        Sale.objects.filter(business=business).delete()
        Purchase.objects.filter(business=business).delete()
        Expense.objects.filter(business=business).delete()
        ExpenseCategory.objects.filter(business=business).delete()
        Product.objects.filter(business=business).delete()
        ProductCategory.objects.filter(business=business).delete()
        Customer.objects.filter(business=business).delete()
        Supplier.objects.filter(business=business).delete()
        SubscriptionRecord.objects.filter(business=business).delete()
        BusinessSettings.objects.filter(business=business).delete()
        BusinessMembership.objects.filter(business=business).delete()
        business.delete()
