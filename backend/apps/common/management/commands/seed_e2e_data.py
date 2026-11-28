import json
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db.models import Q
from django.utils import timezone
from django.utils.timezone import timedelta
from rest_framework.authtoken.models import Token

from apps.accounts.models import User
from apps.audit.models import AuditLog
from apps.businesses.models import (
    Business,
    BusinessMembership,
    BusinessSettings,
    SubscriptionPlan,
    SubscriptionRecord,
)
from apps.customers.models import Customer
from apps.expenses.models import Expense, ExpenseCategory
from apps.inventory.models import InventoryAdjustment, InventoryMovement
from apps.inventory.services import apply_movement
from apps.products.models import Product, ProductCategory
from apps.purchases.models import Purchase
from apps.purchases.services import create_purchase
from apps.sales.models import Payment, Sale
from apps.sales.services import create_sale
from apps.suppliers.models import Supplier
from apps.synchronization.models import SyncOperation

PASSWORD = 'E2ePass123!'


class Command(BaseCommand):
    help = 'Seed deterministic E2E-only data. Never use in production.'

    def add_arguments(self, parser):
        parser.add_argument('--force', action='store_true')

    def handle(self, *args, **options):
        if not options['force']:
            raise CommandError('Pass --force to confirm E2E data seeding.')

        self.clear()

        plan, _ = SubscriptionPlan.objects.get_or_create(
            code='e2e-trial',
            defaults={
                'name': 'E2E Trial',
                'description': 'E2E-only plan.',
                'currency': 'NGN',
                'max_users': 5,
                'max_products': 500,
                'features': ['E2E only'],
                'is_active': True,
            },
        )

        owner = self.user('e2e-owner@smartbiz.local', 'e2e-owner')
        other = self.user('e2e-other@smartbiz.local', 'e2e-other')
        onboarding = self.user('e2e-onboarding@smartbiz.local', 'e2e-onboarding')

        owner_business = self.business(
            owner,
            'e2e-owner-business',
            'E2E Owner Business',
            'e2e-owner@smartbiz.local',
        )
        other_business = self.business(
            other,
            'e2e-other-business',
            'E2E Other Business',
            'e2e-other@smartbiz.local',
        )
        self.subscription(owner_business, plan)
        self.subscription(other_business, plan)

        owner_product = self.product(owner_business, owner, 'E2E-TSHIRT-001', 'E2E Cotton Tee')
        other_product = self.product(other_business, other, 'E2E-MUG-001', 'E2E Other Mug')
        customer = Customer.objects.create(
            business=owner_business,
            name='E2E Customer',
            phone='+2348010009001',
            email='e2e.customer@smartbiz.local',
            credit_limit=Decimal('100000.00'),
        )
        supplier = Supplier.objects.create(
            business=owner_business,
            name='E2E Supplier',
            contact_name='E2E Contact',
            phone='+2348010009002',
            email='e2e.supplier@smartbiz.local',
        )
        expense_category = ExpenseCategory.objects.create(
            business=owner_business,
            name='E2E Transport',
            description='E2E-only expense category.',
        )
        Expense.objects.create(
            business=owner_business,
            category=expense_category,
            description='E2E delivery',
            amount=Decimal('2500.00'),
            expense_date=timezone.now(),
            payment_method='cash',
            reference='E2E-EXP-0001',
            recorded_by=owner,
        )
        create_purchase(
            owner_business,
            supplier,
            timezone.now(),
            [{'product': owner_product.id, 'quantity': Decimal('10'), 'unit_cost': Decimal('1200.00')}],
            payments=[{'amount': Decimal('12000.00'), 'method': 'bank_transfer'}],
            currency='NGN',
            notes='E2E purchase.',
            created_by=owner,
            reference='E2E-PUR-0001',
        )
        sale = create_sale(
            owner_business,
            customer,
            timezone.now(),
            [{'product': owner_product.id, 'quantity': Decimal('2'), 'unit_price': Decimal('2500.00')}],
            payments=[{'amount': Decimal('2500.00'), 'method': 'pos'}],
            currency='NGN',
            notes='E2E sale.',
            created_by=owner,
            reference='E2E-SALE-0001',
        )

        payload = {
            'owner': {
                'email': owner.email,
                'username': owner.username,
                'password': PASSWORD,
                'token': Token.objects.create(user=owner).key,
                'user_id': str(owner.id),
                'business_id': str(owner_business.id),
                'business_slug': owner_business.slug,
                'product_id': str(owner_product.id),
                'product_name': owner_product.name,
                'product_sku': owner_product.sku,
                'product_price': str(owner_product.selling_price),
                'customer_id': str(customer.id),
                'supplier_id': str(supplier.id),
                'expense_category_id': str(expense_category.id),
                'sale_id': str(sale.id),
            },
            'other': {
                'email': other.email,
                'username': other.username,
                'password': PASSWORD,
                'token': Token.objects.create(user=other).key,
                'user_id': str(other.id),
                'business_id': str(other_business.id),
                'business_slug': other_business.slug,
                'product_id': str(other_product.id),
                'product_name': other_product.name,
                'product_sku': other_product.sku,
                'product_price': str(other_product.selling_price),
            },
            'onboarding': {
                'email': onboarding.email,
                'username': onboarding.username,
                'password': PASSWORD,
                'token': Token.objects.create(user=onboarding).key,
                'user_id': str(onboarding.id),
            },
        }
        self.stdout.write(json.dumps(payload))

    def clear(self):
        e2e_users = User.objects.filter(email__startswith='e2e-')
        businesses = Business.objects.filter(Q(slug__startswith='e2e-') | Q(owner__in=e2e_users)).distinct()
        for business in businesses:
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
        User.objects.filter(email__startswith='e2e-').delete()
        SubscriptionPlan.objects.filter(code='e2e-trial').delete()

    def user(self, email, username):
        user, _ = User.objects.get_or_create(
            email=email,
            defaults={'username': username, 'email_verified': True},
        )
        user.set_password(PASSWORD)
        user.email_verified = True
        user.save(update_fields=['password', 'email_verified', 'updated_at'])
        return user

    def business(self, owner, slug, name, email):
        business, _ = Business.objects.get_or_create(
            slug=slug,
            defaults={
                'owner': owner,
                'name': name,
                'business_type': 'E2E',
                'email': email,
                'phone': '+2348010009000',
                'currency': 'NGN',
                'timezone': 'Africa/Lagos',
                'is_active': True,
            },
        )
        BusinessMembership.objects.get_or_create(
            business=business,
            user=owner,
            defaults={'role': 'owner', 'is_active': True},
        )
        BusinessSettings.objects.get_or_create(
            business=business,
            defaults={'low_stock_threshold': Decimal('5.000')},
        )
        return business

    def subscription(self, business, plan):
        SubscriptionRecord.objects.get_or_create(
            business=business,
            plan=plan,
            defaults={
                'status': 'trial',
                'starts_at': timezone.now(),
                'expires_at': timezone.now() + timedelta(days=30),
                'external_reference': f'{business.slug}-e2e',
            },
        )

    def product(self, business, user, sku, name):
        product, _ = Product.objects.get_or_create(
            business=business,
            sku=sku,
            defaults={
                'name': name,
                'unit': 'piece',
                'selling_price': Decimal('2500.00'),
                'cost_price': Decimal('1200.00'),
                'reorder_level': Decimal('5.000'),
                'track_inventory': True,
                'is_active': True,
            },
        )
        category, _ = ProductCategory.objects.get_or_create(
            business=business,
            name='E2E Category',
            defaults={'description': 'E2E-only category.'},
        )
        product.category = category
        product.save(update_fields=['category', 'updated_at'])
        apply_movement(
            product,
            'opening',
            Decimal('100.000'),
            Decimal('1200.00'),
            business=business,
            performed_by=user,
            reference=f'E2E-OPEN-{sku}',
            idempotency_key=f'e2e-open-{sku.lower()}',
            note='E2E opening stock.',
        )
        return product
