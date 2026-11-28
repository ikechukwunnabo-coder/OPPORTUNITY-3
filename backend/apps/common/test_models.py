from decimal import Decimal
from uuid import UUID

import pytest
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.businesses.models import BusinessMembership
from apps.inventory.services import apply_movement
from apps.products.models import ProductCategory
from apps.sales.models import Sale

pytestmark = pytest.mark.django_db


def test_uuid_primary_keys_timestamps_and_relationships(business, product):
    assert isinstance(business.id, UUID)
    assert isinstance(product.id, UUID)
    assert business.created_at is not None
    assert business.updated_at is not None
    assert product.business_id == business.id
    assert product in business.products.all()


def test_soft_delete_restores_active_name_uniqueness(business):
    first = ProductCategory.objects.create(business=business, name='Wax prints')
    second = ProductCategory.objects.create(business=business, name='Gele')

    first.soft_delete()
    first.refresh_from_db()

    assert first.is_deleted is True
    assert first.deleted_at is not None
    assert ProductCategory.objects.filter(business=business, name='Wax prints').count() == 1

    replacement = ProductCategory.objects.create(business=business, name='Wax prints')
    assert replacement.is_deleted is False
    assert second.is_deleted is False


def test_business_membership_is_unique_per_user_and_business(business, user):
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            BusinessMembership.objects.create(business=business, user=user, role='admin')


def test_sale_balance_uses_decimal_arithmetic(business):
    sale = Sale.objects.create(
        business=business,
        reference='MODEL-TEST-SALE-001',
        sale_date=timezone.now(),
        total_amount=Decimal('12500.50'),
        paid_amount=Decimal('5000.25'),
    )

    assert sale.balance_amount == Decimal('7500.25')

    sale.paid_amount = Decimal('12500.50')
    assert sale.balance_amount == Decimal('0.00')


def test_inventory_movements_update_weighted_average_cost_and_block_negative_stock(product):
    apply_movement(product, 'opening', Decimal('10.000'), Decimal('100.00'))
    apply_movement(product, 'purchase', Decimal('10.000'), Decimal('200.00'))
    product.refresh_from_db()

    assert product.stock_quantity == Decimal('20.000')
    assert product.cost_price == Decimal('150.00')

    with pytest.raises(ValueError):
        apply_movement(product, 'sale', Decimal('-21.000'), Decimal('150.00'))
