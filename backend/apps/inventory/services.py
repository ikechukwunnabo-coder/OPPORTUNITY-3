from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.common.services import QUANTITY_ZERO


def as_decimal(value, default='0'):
    return Decimal(str(value if value not in (None, '') else default))


def get_stock_balance(product):
    total = product.inventory_movements.aggregate(total=models_sum())['total']
    if total is None:
        return as_decimal(product.stock_quantity)
    return total


def models_sum():
    from django.db.models import Sum

    return Sum('quantity')


def reconcile_inventory(business, *, product_id=None):
    from apps.products.models import Product

    products = Product.objects.filter(business=business, is_deleted=False, is_active=True)
    if product_id:
        products = products.filter(id=product_id)

    rows = []
    for product in products:
        ledger_balance = get_stock_balance(product)
        cached = as_decimal(product.stock_quantity)
        delta = cached - as_decimal(ledger_balance)
        valuation = as_decimal(ledger_balance) * as_decimal(product.cost_price)
        is_low_stock = bool(product.track_inventory and as_decimal(ledger_balance) <= as_decimal(product.reorder_level))
        rows.append(
            {
                'product_id': str(product.id),
                'name': product.name,
                'sku': product.sku,
                'cached_quantity': cached,
                'ledger_quantity': as_decimal(ledger_balance),
                'delta': delta,
                'unit_cost': as_decimal(product.cost_price),
                'valuation': valuation,
                'reorder_level': as_decimal(product.reorder_level),
                'is_low_stock': is_low_stock,
            }
        )

    total_valuation = sum((row['valuation'] for row in rows), Decimal('0.00'))
    return {
        'business': str(business.id),
        'product_count': len(rows),
        'total_valuation': total_valuation,
        'discrepancy_count': sum(1 for row in rows if row['delta'] != 0),
        'low_stock_count': sum(1 for row in rows if row['is_low_stock']),
        'rows': rows,
    }


@transaction.atomic
def apply_movement(
    product,
    movement_type,
    quantity,
    unit_cost='0',
    *,
    business=None,
    performed_by=None,
    reference='',
    idempotency_key='',
    sale=None,
    purchase=None,
    adjustment=None,
    movement_date=None,
    note='',
):
    from apps.inventory.models import InventoryMovement

    delta = as_decimal(quantity)
    cost = as_decimal(unit_cost)
    if delta == QUANTITY_ZERO:
        raise ValueError('Inventory movement quantity cannot be zero.')

    if idempotency_key:
        existing = InventoryMovement.objects.filter(
            business_id=business.id if business else product.business_id,
            idempotency_key=idempotency_key,
        ).first()
        if existing:
            return existing

    locked_product = type(product).objects.select_for_update().get(pk=product.pk)
    current_balance = as_decimal(locked_product.stock_quantity)
    new_balance = current_balance + delta
    if new_balance < 0:
        raise ValueError('Insufficient stock to complete this movement.')

    movement = InventoryMovement.objects.create(
        business=business or locked_product.business,
        product=locked_product,
        movement_type=movement_type,
        quantity=delta,
        unit_cost=cost,
        reference=reference,
        idempotency_key=idempotency_key,
        sale=sale,
        purchase=purchase,
        adjustment=adjustment,
        movement_date=movement_date or timezone.now(),
        performed_by=performed_by,
        note=note,
    )

    update_fields = ['stock_quantity', 'updated_at']
    locked_product.stock_quantity = new_balance
    if movement_type == 'opening':
        locked_product.cost_price = cost
        update_fields.append('cost_price')
    elif movement_type == 'purchase' and new_balance > 0:
        current_cost = as_decimal(locked_product.cost_price)
        locked_product.cost_price = ((current_balance * current_cost) + (delta * cost)) / new_balance
        update_fields.append('cost_price')
    locked_product.save(update_fields=update_fields)

    return movement


@transaction.atomic
def apply_adjustment(adjustment, performed_by=None):
    from django.utils import timezone

    if adjustment.status == 'applied':
        return adjustment

    apply_movement(
        adjustment.product,
        adjustment.adjustment_type,
        adjustment.quantity_delta,
        adjustment.product.cost_price,
        business=adjustment.business,
        performed_by=performed_by or adjustment.performed_by,
        reference=f'ADJ-{adjustment.id}',
        adjustment=adjustment,
        note=adjustment.reason,
        idempotency_key=f'adjustment-{adjustment.id}',
    )
    adjustment.status = 'applied'
    adjustment.applied_at = timezone.now()
    adjustment.save(update_fields=['status', 'applied_at', 'updated_at'])
    return adjustment
