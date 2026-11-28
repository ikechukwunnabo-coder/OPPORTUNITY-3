import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useBusiness } from '../../api/businesses'
import { useProducts } from '../../api/products'
import { useCreatePurchase, usePurchases } from '../../api/purchases'
import { useSuppliers } from '../../api/suppliers'
import { FormErrorSummary, PaginationControls, QueryState, RhfInput, RhfSelect } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, DataTable, StatusPill, useToast, type Column } from '../../components/ui'
import { formatDate, formatMoney, idempotencyKey, todayISO } from '../../lib/format'
import type { Purchase } from '../../types/api'

const pageSize = 20

const schema = z.object({
  supplier: z.string().optional(),
  purchase_date: z.string().min(1, 'Choose a date.'),
  product: z.string().min(1, 'Choose a product.'),
  quantity: z.string().regex(/^\d+(\.\d{1,3})?$/, 'Enter a valid quantity.'),
  unit_cost: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid cost.'),
  tax_amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount.'),
  amount_paid: z.union([z.literal(''), z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount.')]),
  payment_method: z.string().min(1, 'Choose a payment method.'),
  notes: z.string().optional(),
})

type Values = z.infer<typeof schema>

export function PurchaseRecordsScreen() {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const business = useBusiness()
  const products = useProducts({ page_size: 200 })
  const suppliers = useSuppliers({ page_size: 200 })
  const purchases = usePurchases({ page, page_size: pageSize, ordering: '-purchase_date' })
  const createPurchase = useCreatePurchase()
  const key = useMemo(() => idempotencyKey('purchase'), [])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      supplier: '',
      purchase_date: todayISO(),
      product: '',
      quantity: '1',
      unit_cost: '0',
      tax_amount: '0',
      amount_paid: '',
      payment_method: 'cash',
      notes: '',
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    const paid = Number(values.amount_paid || '0')
    const reference = `P-${key.slice(-8).toUpperCase()}`
    try {
      await createPurchase.mutateAsync({
        supplier: values.supplier || undefined,
        purchase_date: values.purchase_date,
        items: [{ product: values.product, quantity: values.quantity, unit_cost: values.unit_cost }],
        payments:
          paid > 0
            ? [
                {
                  amount: values.amount_paid as string,
                  method: values.payment_method,
                  reference,
                  idempotency_key: `${key}-payment`,
                },
              ]
            : [],
        tax_amount: values.tax_amount,
        currency: business.data?.currency ?? 'NGN',
        notes: values.notes,
        reference,
        idempotency_key: key,
      })
      toast.notify('Purchase recorded.')
      reset({
        supplier: '',
        purchase_date: todayISO(),
        product: '',
        quantity: '1',
        unit_cost: '0',
        tax_amount: '0',
        amount_paid: '',
        payment_method: 'cash',
        notes: '',
      })
    } catch {
      toast.notify('We could not record this purchase. Check the details and try again.')
    }
  })

  const columns: Column<Purchase>[] = [
    { key: 'reference', label: 'Reference' },
    { key: 'purchase_date', label: 'Date', render: (row) => formatDate(row.purchase_date) },
    { key: 'status', label: 'Status', render: (row) => <StatusPill variant="neutral">{row.status}</StatusPill> },
    { key: 'total_amount', label: 'Total', align: 'right', render: (row) => formatMoney(row.total_amount, business.data?.currency ?? 'NGN') },
    { key: 'balance_amount', label: 'Balance', align: 'right', render: (row) => formatMoney(row.balance_amount, business.data?.currency ?? 'NGN') },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Purchase records"
        description="Record supplier purchases and the payments made against them."
      />
      <Card title="New purchase" description="Add stock from a supplier and record any immediate payment.">
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <FormErrorSummary error={createPurchase.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <RhfSelect
              name="supplier"
              label="Supplier"
              register={register}
              errors={errors}
              options={(suppliers.data?.results ?? []).map((supplier) => ({ value: supplier.id, label: supplier.name }))}
            />
            <RhfInput name="purchase_date" label="Purchase date" type="date" register={register} errors={errors} required />
            <RhfSelect
              name="product"
              label="Product"
              register={register}
              errors={errors}
              required
              options={(products.data?.results ?? []).map((product) => ({ value: product.id, label: product.name }))}
            />
            <RhfInput name="quantity" label="Quantity" register={register} errors={errors} required />
            <RhfInput name="unit_cost" label="Unit cost" register={register} errors={errors} required />
            <RhfInput name="tax_amount" label="Tax" register={register} errors={errors} />
            <RhfInput name="amount_paid" label="Amount paid now" register={register} errors={errors} />
            <RhfSelect
              name="payment_method"
              label="Payment method"
              register={register}
              errors={errors}
              options={[
                { value: 'cash', label: 'Cash' },
                { value: 'bank_transfer', label: 'Bank transfer' },
                { value: 'pos', label: 'POS' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </div>
          <RhfInput name="notes" label="Notes" register={register} errors={errors} />
          <Button type="submit" loading={isSubmitting || createPurchase.isPending}>
            Record purchase
          </Button>
        </form>
      </Card>
      <QueryState query={purchases} loadingLabel="Loading purchases">
        <Card title="Purchase history">
          <DataTable
            columns={columns}
            rows={purchases.data?.results ?? []}
            caption="Purchase records"
            emptyMessage="No purchases have been recorded."
          />
          <div className="mt-4">
            <PaginationControls
              page={page}
              count={purchases.data?.count ?? 0}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </Card>
      </QueryState>
    </div>
  )
}
