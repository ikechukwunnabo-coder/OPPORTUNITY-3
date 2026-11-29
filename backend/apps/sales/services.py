import uuid
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.services import generate_reference, log_action
from apps.customers.models import Customer
from apps.inventory.services import apply_movement, as_decimal
from apps.sales.models import Payment, Sale, SaleItem


PAYMENT_DIRECTIONS = {
    'sale_payment': 'in',
    'customer_credit_repayment': 'in',
    'supplier_payment': 'out',
    'owner_contribution': 'in',
    'owner_withdrawal': 'out',
    'sale_refund': 'out',
}


def _sale_paid_total(sale):
    from django.db.models import Sum

    paid = Payment.objects.filter(
        business=sale.business,
        sale=sale,
        payment_type='sale_payment',
    ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    refunded = Payment.objects.filter(
        business=sale.business,
        sale=sale,
        payment_type='sale_refund',
    ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    return paid - refunded


def _customer_outstanding(customer):
    from apps.customers.services import customer_balance

    return customer_balance(customer)


def _supplier_outstanding(supplier):
    from apps.suppliers.services import supplier_balance

    return supplier_balance(supplier)


@transaction.atomic
def record_payment(
    business,
    payment_type,
    amount,
    *,
    direction=None,
    method='cash',
    payment_date=None,
    customer=None,
    supplier=None,
    sale=None,
    purchase=None,
    reference='',
    idempotency_key='',
    currency='NGN',
    recorded_by=None,
    request=None,
):
    from django.db import models

    value = as_decimal(amount)
    if value <= 0:
        raise ValidationError({'amount': 'Payment amount must be greater than zero.'})

    if idempotency_key:
        existing = Payment.objects.filter(business=business, idempotency_key=idempotency_key).first()
        if existing:
            return existing

    if payment_type not in PAYMENT_DIRECTIONS:
        raise ValidationError({'payment_type': 'Unsupported payment type.'})

    expected_direction = PAYMENT_DIRECTIONS[payment_type]
    if direction and direction != expected_direction:
        raise ValidationError({'direction': f'Direction must be {expected_direction} for {payment_type}.'})
    resolved_direction = expected_direction

    customer = customer or (sale.customer if sale else None)
    supplier = supplier or (purchase.supplier if purchase else None)

    if sale and sale.business_id != business.id:
        raise ValidationError({'sale': 'Sale is not available in this business.'})
    if purchase and purchase.business_id != business.id:
        raise ValidationError({'purchase': 'Purchase is not available in this business.'})
    if customer and customer.business_id != business.id:
        raise ValidationError({'customer': 'Customer is not available in this business.'})
    if supplier and supplier.business_id != business.id:
        raise ValidationError({'supplier': 'Supplier is not available in this business.'})

    if sale and payment_type in ('sale_payment', 'sale_refund'):
        sale = Sale.objects.select_for_update().get(pk=sale.pk)

    if payment_type == 'sale_payment':
        if not sale:
            raise ValidationError({'sale': 'Sale is required for sale payments.'})
        if sale.status == 'voided':
            raise ValidationError({'sale': 'Cannot record payment for a voided sale.'})
        if value > sale.balance_amount:
            raise ValidationError({'amount': 'Payment exceeds the outstanding sale balance.'})
    elif payment_type == 'customer_credit_repayment':
        if not customer:
            raise ValidationError({'customer': 'Customer is required for repayments.'})
        outstanding = _customer_outstanding(customer)
        if value > outstanding:
            raise ValidationError({'amount': 'Payment exceeds the outstanding customer balance.'})
    elif payment_type == 'supplier_payment':
        if not supplier and not purchase:
            raise ValidationError({'supplier': 'Supplier or purchase is required for supplier payments.'})
        if purchase and value > purchase.balance_amount:
            raise ValidationError({'amount': 'Payment exceeds the outstanding purchase balance.'})
        if supplier:
            outstanding = _supplier_outstanding(supplier)
            if value > outstanding:
                raise ValidationError({'amount': 'Payment exceeds the outstanding supplier balance.'})
    elif payment_type == 'sale_refund':
        if not sale:
            raise ValidationError({'sale': 'Sale is required for refunds.'})
        refundable = _sale_paid_total(sale)
        if value > refundable:
            raise ValidationError({'amount': 'Refund exceeds refundable sale payments.'})

    payment = Payment.objects.create(
        business=business,
        sale=sale,
        purchase=purchase,
        customer=customer,
        supplier=supplier,
        payment_type=payment_type,
        direction=resolved_direction,
        method=method,
        amount=value,
        currency=currency,
        reference=reference,
        idempotency_key=idempotency_key,
        payment_date=payment_date or timezone.now(),
        recorded_by=recorded_by,
    )

    if sale and payment_type in ('sale_payment', 'sale_refund'):
        paid_total = _sale_paid_total(sale)
        sale.paid_amount = max(paid_total, Decimal('0.00'))
        sale.save(update_fields=['paid_amount', 'updated_at'])
    if purchase and payment_type == 'supplier_payment':
        purchase.amount_paid = Decimal(str(purchase.amount_paid)) + value
        purchase.save(update_fields=['amount_paid', 'updated_at'])

    log_action(
        business,
        recorded_by,
        'payment_recorded',
        'payment',
        payment.id,
        {'amount': str(value), 'payment_type': payment_type},
        request,
    )
    return payment


@transaction.atomic
def create_sale(
    business,
    customer,
    sale_date,
    items,
    *,
    payments=None,
    discount_amount='0',
    tax_amount='0',
    currency='NGN',
    notes='',
    created_by=None,
    reference='',
    idempotency_key='',
    request=None,
):
    if idempotency_key:
        existing = Sale.objects.filter(business=business, idempotency_key=idempotency_key).first()
        if existing:
            return existing

    if not items:
        raise ValidationError({'items': 'At least one sale item is required.'})

    from apps.products.models import Product

    customer_instance = None
    if customer:
        customer_instance = (
            customer
            if isinstance(customer, Customer)
            else Customer.objects.filter(id=customer, business=business, is_deleted=False).first()
        )
        if customer_instance is None:
            raise ValidationError({'customer': 'Customer is not available in this business.'})

    prepared_items = []
    totals_by_product = {}
    for raw in items:
        product_id = raw.get('product') if isinstance(raw, dict) else raw.product
        product = Product.objects.filter(id=product_id, business=business, is_deleted=False).first()
        if not product:
            raise ValidationError({'items': f'Product {product_id} is not available.'})
        quantity = as_decimal(raw.get('quantity'))
        unit_price = as_decimal(raw.get('unit_price', product.selling_price))
        item_discount = as_decimal(raw.get('discount_amount', '0'))
        if quantity <= 0:
            raise ValidationError({'items': 'Sale quantities must be greater than zero.'})
        if unit_price < 0 or item_discount < 0:
            raise ValidationError({'items': 'Sale prices and discounts cannot be negative.'})
        line_total = (quantity * unit_price) - item_discount
        if line_total < 0:
            raise ValidationError({'items': 'Item discount cannot exceed the item subtotal.'})
        totals_by_product[product.id] = totals_by_product.get(product.id, Decimal('0')) + quantity
        prepared_items.append((product, quantity, unit_price, item_discount, line_total))

    for product_id, total_quantity in totals_by_product.items():
        product = Product.objects.select_for_update().get(id=product_id)
        if not product.track_inventory and total_quantity > 0:
            continue
        if total_quantity > as_decimal(product.stock_quantity):
            raise ValidationError({'items': f'Insufficient stock for {product.name}.'})

    subtotal = sum((item[4] for item in prepared_items), Decimal('0'))
    discount = as_decimal(discount_amount)
    tax = as_decimal(tax_amount)
    if discount < 0:
        raise ValidationError({'discount_amount': 'Discount cannot be negative.'})
    if tax < 0:
        raise ValidationError({'tax_amount': 'Tax cannot be negative.'})
    total = subtotal - discount + tax
    if total < 0:
        raise ValidationError({'discount_amount': 'Discount cannot exceed the sale subtotal.'})

    sale = Sale.objects.create(
        business=business,
        customer=customer_instance,
        reference=reference or generate_reference('SALE', Sale, business),
        idempotency_key=idempotency_key,
        sale_date=sale_date or timezone.now(),
        status='completed',
        currency=currency,
        subtotal_amount=subtotal,
        discount_amount=discount,
        tax_amount=tax,
        total_amount=total,
        notes=notes,
        created_by=created_by,
    )

    for product, quantity, unit_price, item_discount, line_total in prepared_items:
        SaleItem.objects.create(
            sale=sale,
            product=product,
            product_name=product.name,
            quantity=quantity,
            unit_price=unit_price,
            unit_cost=as_decimal(product.cost_price),
            discount_amount=item_discount,
            line_total=line_total,
        )
        if product.track_inventory:
            apply_movement(
                product,
                'sale',
                -quantity,
                as_decimal(product.cost_price),
                business=business,
                performed_by=created_by,
                reference=sale.reference,
                sale=sale,
                movement_date=sale.sale_date,
                idempotency_key=f'sale-{sale.id}-{product.id}',
                note=f'Sale {sale.reference}',
            )

    for payment_data in payments or []:
        if isinstance(payment_data, dict):
            amount = payment_data.get('amount')
            method = payment_data.get('method', 'cash')
            payment_date_value = payment_data.get('payment_date')
            payment_reference = payment_data.get('reference', '')
            payment_idempotency = payment_data.get('idempotency_key', '')
            payment_currency = payment_data.get('currency', currency)
        else:
            amount = getattr(payment_data, 'amount', None)
            method = getattr(payment_data, 'method', 'cash')
            payment_date_value = getattr(payment_data, 'payment_date', None)
            payment_reference = getattr(payment_data, 'reference', '')
            payment_idempotency = getattr(payment_data, 'idempotency_key', '')
            payment_currency = getattr(payment_data, 'currency', currency)
        if amount in (None, ''):
            continue
        record_payment(
            business,
            'sale_payment',
            amount,
            method=method,
            payment_date=payment_date_value,
            customer=customer_instance,
            sale=sale,
            reference=payment_reference,
            idempotency_key=payment_idempotency,
            currency=payment_currency,
            recorded_by=created_by,
            request=request,
        )

    sale.refresh_from_db()

    log_action(
        business,
        created_by,
        'sale_created',
        'sale',
        sale.id,
        {'reference': sale.reference, 'total': str(total)},
        request,
    )
    return sale


@transaction.atomic
def void_sale(sale, reason='', performed_by=None, request=None):
    if sale.status == 'voided':
        return sale

    refundable = _sale_paid_total(sale)
    if refundable > 0:
        record_payment(
            sale.business,
            'sale_refund',
            refundable,
            method='other',
            customer=sale.customer,
            sale=sale,
            reference=f'VOID-{sale.reference}',
            idempotency_key=f'void-refund-{sale.id}',
            currency=sale.currency,
            recorded_by=performed_by,
            request=request,
        )

    for item in sale.items.select_related('product'):
        if item.product.track_inventory:
            apply_movement(
                item.product,
                'correction',
                item.quantity,
                item.unit_cost,
                business=sale.business,
                performed_by=performed_by,
                reference=f'VOID-{sale.reference}',
                sale=sale,
                idempotency_key=f'void-{sale.id}-{item.id}',
                note=reason or f'Voided sale {sale.reference}',
            )

    sale.status = 'voided'
    sale.voided_at = timezone.now()
    sale.void_reason = reason
    sale.paid_amount = max(_sale_paid_total(sale), Decimal('0.00'))
    sale.save(update_fields=['status', 'voided_at', 'void_reason', 'paid_amount', 'updated_at'])
    log_action(
        sale.business,
        performed_by,
        'sale_voided',
        'sale',
        sale.id,
        {'reference': sale.reference, 'reason': reason},
        request,
    )
    return sale


@transaction.atomic
def return_sale(
    sale,
    items,
    *,
    reason='',
    refund_method='cash',
    payment_date=None,
    reference='',
    idempotency_key='',
    performed_by=None,
    request=None,
):
    from django.db.models import Sum

    if sale.status == 'voided':
        raise ValidationError({'sale': 'Cannot return a voided sale.'})
    if not items:
        raise ValidationError({'items': 'At least one return item is required.'})

    if idempotency_key:
        existing_payment = Payment.objects.filter(
            business=sale.business,
            idempotency_key=idempotency_key,
            payment_type='sale_refund',
        ).select_related('sale').first()
        if existing_payment and existing_payment.sale_id == sale.id:
            return sale

    requested = {}
    for raw in items:
        sale_item_id = raw.get('sale_item_id') if isinstance(raw, dict) else getattr(raw, 'sale_item_id', None)
        quantity = as_decimal(raw.get('quantity') if isinstance(raw, dict) else getattr(raw, 'quantity', None))
        if not sale_item_id:
            raise ValidationError({'items': 'Sale item is required.'})
        if quantity <= 0:
            raise ValidationError({'items': 'Return quantity must be greater than zero.'})
        key = str(sale_item_id)
        requested[key] = requested.get(key, Decimal('0')) + quantity

    sale_items = {
        str(item.id): item
        for item in sale.items.select_related('product').select_for_update()
    }

    refund_total = Decimal('0.00')
    cogs_reduction = Decimal('0.00')
    for sale_item_id, quantity in requested.items():
        sale_item = sale_items.get(sale_item_id)
        if sale_item is None:
            raise ValidationError({'items': 'Sale item is not available for this sale.'})
        remaining = as_decimal(sale_item.quantity) - as_decimal(sale_item.returned_quantity)
        if quantity > remaining:
            raise ValidationError({'items': f'Return quantity exceeds remaining quantity for {sale_item.product_name}.'})

        unit_gross = as_decimal(sale_item.unit_price)
        line_discount = as_decimal(sale_item.discount_amount)
        sold_qty = as_decimal(sale_item.quantity)
        discount_per_unit = (line_discount / sold_qty) if sold_qty else Decimal('0.00')
        line_refund = (unit_gross * quantity) - (discount_per_unit * quantity)
        if line_refund < 0:
            line_refund = Decimal('0.00')

        refund_total += line_refund
        cogs_reduction += as_decimal(sale_item.unit_cost) * quantity

        sale_item.returned_quantity = as_decimal(sale_item.returned_quantity) + quantity
        sale_item.save(update_fields=['returned_quantity', 'updated_at'])

        if sale_item.product.track_inventory:
            movement_key = idempotency_key or uuid.uuid4().hex[:12]
            apply_movement(
                sale_item.product,
                'return',
                quantity,
                sale_item.unit_cost,
                business=sale.business,
                performed_by=performed_by,
                reference=reference or f'RET-{sale.reference}',
                sale=sale,
                movement_date=payment_date or timezone.now(),
                idempotency_key=f'ret-{sale.id.hex[:12]}-{sale_item.id.hex[:12]}-{movement_key[:12]}',
                note=reason or f'Return for sale {sale.reference}',
            )

    refund_total = refund_total.quantize(Decimal('0.01'))
    if refund_total <= 0:
        raise ValidationError({'items': 'Return amount must be greater than zero.'})

    sale.total_amount = max(as_decimal(sale.total_amount) - refund_total, Decimal('0.00'))
    refundable_paid = _sale_paid_total(sale)
    refund_payment_amount = min(refund_total, max(refundable_paid, Decimal('0.00')))

    if refund_payment_amount > 0:
        record_payment(
            sale.business,
            'sale_refund',
            refund_payment_amount,
            method=refund_method,
            payment_date=payment_date,
            customer=sale.customer,
            sale=sale,
            reference=reference or f'REFUND-{sale.reference}',
            idempotency_key=idempotency_key,
            currency=sale.currency,
            recorded_by=performed_by,
            request=request,
        )

    sale.paid_amount = max(_sale_paid_total(sale), Decimal('0.00'))
    sale.save(update_fields=['total_amount', 'paid_amount', 'updated_at'])

    log_action(
        sale.business,
        performed_by,
        'sale_returned',
        'sale',
        sale.id,
        {'reference': sale.reference, 'refund_total': str(refund_total), 'reason': reason},
        request,
    )
    sale.refresh_from_db()
    return sale
