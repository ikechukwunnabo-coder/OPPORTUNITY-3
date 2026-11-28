# SMARTBIZ Accounting Calculation Specification

## Scope and Disclaimer
SMARTBIZ provides operational financial and inventory calculations for small businesses. It is **not a substitute for complete accounting software**, statutory accounting records, tax filing systems, or professional accounting advice. Calculations support day-to-day business management and should be reviewed by qualified professionals for compliance reporting.

## Conventions
- Money: `Decimal(14,2)`, currency stored per transaction (`NGN` default).
- Quantity: `Decimal(14,3)`.
- Dates: ISO datetimes; report filters use `date_from`/`date_to`.
- Calculations include completed/active records unless stated.

## Sales
- **Gross sales:** `total_amount + sale_discount + item_discounts - tax`.
- **Item discount:** stored per sale line; line subtotal is `quantity * unit_price - item_discount`.
- **Net sales:** `gross_sales - item_discounts - sale_discount`, excluding tax.
- **Total billed:** `net_sales + tax`, stored as `Sale.total_amount`.
- **Discounts:** item and sale discounts must be `>= 0`; sale discount cannot exceed subtotal.
- **Tax:** `tax_amount >= 0`, supplied as amount at sale creation.
- **Returns/refunds:** return reduces sale total by returned net amount: `returned_qty * unit_price - proportional_item_discount`. Returned quantity cannot exceed sold quantity. Refund payment is money out (`sale_refund`) and reduces net paid.
- **Paid amount:** `max(sum(sale_payment) - sum(sale_refund), 0)`.
- **Balance due:** `max(total_amount - paid_amount, 0)`.

## Payments
- Direction is enforced by `payment_type`: money in = `sale_payment`, `customer_credit_repayment`, `owner_contribution`; money out = `supplier_payment`, `owner_withdrawal`, `sale_refund`.
- Methods tracked separately: `cash`, `bank_transfer`, `pos`, `other`.
- **Customer repayments** cannot exceed outstanding customer balance.
- **Supplier payments** cannot exceed outstanding supplier/purchase balance as applicable.
- Overpayments are rejected with DRF validation errors.

## COGS and Profit
- **Costing method:** weighted average cost.
  - Opening stock: `cost_price = opening_unit_cost`.
  - Purchase: `new_cost = ((old_qty * old_cost) + (incoming_qty * incoming_cost)) / (old_qty + incoming_qty)` when new balance > 0.
- **Sale COGS snapshot:** sale items store `unit_cost` at sale time.
- **COGS:** `sum(quantity * unit_cost) - sum(returned_quantity * unit_cost)` for completed sales in period.
- **Gross profit:** `revenue - COGS`, revenue = completed net sales excluding tax.
- **Operating expenses:** sum of non-deleted expenses in period.
- **Operating profit:** `gross_profit - operating_expenses`.
- Owner contributions are not revenue; owner withdrawals are not operating expenses; credit repayments are not new sales.

## Debt
- **Customer outstanding debt:** `sum(completed sale totals) - sum(sale_payment + customer_credit_repayment) + sum(sale_refund)`, floored at 0.
- **Supplier outstanding debt:** `sum(completed purchase totals) - sum(supplier_payment)`, floored at 0.
- Voided sales are excluded from completed-sales totals; sale paid is recalculated from payment ledger and received payments are reversed with `sale_refund`.

## Inventory
- `Product.stock_quantity` is cached; `InventoryMovement` ledger records all movements.
- **Ledger balance:** sum of movement quantities.
- **Valuation:** `quantity * cost_price` by product; reconciliation reports cached, ledger, delta, valuation.
- **Delta:** `cached_quantity - ledger_quantity`.
- **Low stock:** `track_inventory and quantity <= reorder_level`.
- Movement types: `opening`, `purchase`, `sale`, `return`, `adjustment`, `damage`, `correction`.
- Sales reduce stock; purchases increase; returns create positive `return` movements at original unit cost; sale voids create reversing `correction` movements; adjustments require reason; negative stock is prevented.

## Voids
- **Sale void:** refunds received payments with `sale_refund`, restores stock with reversing `correction` movements, marks sale voided, preserves history, recalculates paid from ledger.
- **Purchase void:** creates reversing `correction` movements (negative quantity) at original purchase cost, marks purchase voided with reason/timestamp.

## Dashboard
- `today_sales`: completed sale total for current date.
- `month_sales`: completed sale total from month start.
- `month_expenses`: operating expenses from month start.
- `gross_profit`, `operating_profit`: month-to-date P&L.
- `outstanding_customer_debt`: total positive customer balances.
- `inventory_valuation`: active inventory valuation.
- `low_stock_count`: tracked products at/below reorder level.
- `recent_transactions`: recent sales and payments.
