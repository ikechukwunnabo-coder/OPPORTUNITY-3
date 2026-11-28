from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.services import generate_reference, log_action
from apps.inventory.services import apply_movement, as_decimal
from apps.purchases.models import Purchase, PurchaseItem
from apps.sales.services import record_payment


@transaction.atomic
def create_purchase(
    business,
    supplier,
    purchase_date,
    items,
    *,
    payments=None,
    tax_amount='0',
    currency='NGN',
    notes='',
    created_by=None,
    reference='',
    request=None,
):
    if not items:
        raise ValidationError({'items': 'At least one purchase item is required.'})

    from apps.products.models import Product

    prepared_items = []
    for raw in items:
        product_id = raw.get('product') if isinstance(raw, dict) else raw.product
        product = Product.objects.filter(id=product_id, business=business, is_deleted=False).first()
        if not product:
            raise ValidationError({'items': f'Product {product_id} is not available.'})
        quantity = as_decimal(raw.get('quantity'))
        unit_cost = as_decimal(raw.get('unit_cost'))
        if quantity <= 0:
            raise ValidationError({'items': 'Purchase quantities must be greater than zero.'})
        if unit_cost < 0:
            raise ValidationError({'items': 'Purchase unit costs cannot be negative.'})
        prepared_items.append((product, quantity, unit_cost, quantity * unit_cost))

    subtotal = sum((item[3] for item in prepared_items), Decimal('0'))
    tax = as_decimal(tax_amount)
    total = subtotal + tax

    purchase = Purchase.objects.create(
        business=business,
        supplier=supplier,
        reference=reference or generate_reference('PUR', Purchase, business),
        purchase_date=purchase_date or timezone.now(),
        status='completed',
        currency=currency,
        subtotal_amount=subtotal,
        tax_amount=tax,
        total_amount=total,
        notes=notes,
        created_by=created_by,
    )

    for product, quantity, unit_cost, line_total in prepared_items:
        PurchaseItem.objects.create(
            purchase=purchase,
            product=product,
            product_name=product.name,
            quantity=quantity,
            unit_cost=unit_cost,
            line_total=line_total,
        )
        apply_movement(
            product,
            'purchase',
            quantity,
            unit_cost,
            business=business,
            performed_by=created_by,
            reference=purchase.reference,
            purchase=purchase,
            movement_date=purchase.purchase_date,
            idempotency_key=f'pur-{purchase.id}-{product.id}',
            note=f'Purchase {purchase.reference}',
        )

    for payment_data in payments or []:
        amount = payment_data.get('amount') if isinstance(payment_data, dict) else getattr(payment_data, 'amount', None)
        if amount in (None, ''):
            continue
        record_payment(
            business,
            'supplier_payment',
            amount,
            method=payment_data.get('method', 'cash') if isinstance(payment_data, dict) else getattr(payment_data, 'method', 'cash'),
            payment_date=payment_data.get('payment_date') if isinstance(payment_data, dict) else getattr(payment_data, 'payment_date', None),
            supplier=supplier,
            purchase=purchase,
            reference=payment_data.get('reference', '') if isinstance(payment_data, dict) else getattr(payment_data, 'reference', ''),
            idempotency_key=payment_data.get('idempotency_key', '') if isinstance(payment_data, dict) else getattr(payment_data, 'idempotency_key', ''),
            currency=currency,
            recorded_by=created_by,
            request=request,
        )

    log_action(
        business,
        created_by,
        'purchase_created',
        'purchase',
        purchase.id,
        {'reference': purchase.reference, 'total': str(total)},
        request,
    )
    return purchase


def record_supplier_payment(purchase, amount, **kwargs):
    return record_payment(
        purchase.business,
        'supplier_payment',
        amount,
        supplier=purchase.supplier,
        purchase=purchase,
        **kwargs,
    )


@transaction.atomic
def void_purchase(purchase, reason='', performed_by=None, request=None):
    if purchase.status == 'voided':
        return purchase

    for item in purchase.items.select_related('product'):
        if item.product.track_inventory:
            apply_movement(
                item.product,
                'correction',
                -item.quantity,
                item.unit_cost,
                business=purchase.business,
                performed_by=performed_by,
                reference=f'VOID-{purchase.reference}',
                purchase=purchase,
                idempotency_key=f'vp-{purchase.id.hex[:12]}-{item.id.hex[:12]}',
                note=reason or f'Voided purchase {purchase.reference}',
            )

    purchase.status = 'voided'
    purchase.voided_at = timezone.now()
    purchase.void_reason = reason
    purchase.save(update_fields=['status', 'voided_at', 'void_reason', 'updated_at'])
    log_action(
        purchase.business,
        performed_by,
        'purchase_voided',
        'purchase',
        purchase.id,
        {'reference': purchase.reference, 'reason': reason},
        request,
    )
    return purchase
