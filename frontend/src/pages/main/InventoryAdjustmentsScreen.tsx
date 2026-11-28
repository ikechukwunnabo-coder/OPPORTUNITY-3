import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCreateAdjustment, useInventoryAdjustments } from '../../api/inventory'
import { useProducts } from '../../api/products'
import { FormErrorSummary, PaginationControls, QueryState, RhfInput, RhfSelect, RhfTextarea } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, DataTable, StatusPill, useToast, type Column } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import type { InventoryAdjustment } from '../../types/api'

const pageSize = 20

const schema = z
  .object({
    product: z.string().min(1, 'Choose a product.'),
    adjustment_type: z.enum(['stock_count', 'damage', 'correction']),
    quantity_delta: z.string().regex(/^-?\d+(\.\d{1,3})?$/, 'Enter a valid quantity.'),
    reason: z.string().min(3, 'Give a short reason.'),
  })
  .refine((values) => Number(values.quantity_delta) !== 0, {
    path: ['quantity_delta'],
    message: 'Quantity cannot be zero.',
  })

type Values = z.infer<typeof schema>

export function InventoryAdjustmentsScreen() {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const products = useProducts({ page_size: 200 })
  const adjustments = useInventoryAdjustments({ page, page_size: pageSize })
  const createAdjustment = useCreateAdjustment()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { product: '', adjustment_type: 'stock_count', quantity_delta: '', reason: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createAdjustment.mutateAsync(values)
      toast.notify('Stock adjustment applied.')
      reset({ product: '', adjustment_type: 'stock_count', quantity_delta: '', reason: '' })
    } catch {
      toast.notify('We could not apply this adjustment. Check the details and try again.')
    }
  })

  const columns: Column<InventoryAdjustment>[] = [
    { key: 'adjustment_type', label: 'Type' },
    { key: 'quantity_delta', label: 'Change', align: 'right' },
    { key: 'reason', label: 'Reason' },
    { key: 'applied_at', label: 'Applied', render: (row) => formatDateTime(row.applied_at) },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusPill variant={row.status === 'applied' ? 'success' : 'neutral'}>{row.status}</StatusPill>,
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader title="Adjust stock" description="Record stock counts, damage, and corrections." />
      <Card title="New adjustment" description="Positive quantities add stock; negative quantities remove it.">
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <FormErrorSummary error={createAdjustment.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <RhfSelect
              name="product"
              label="Product"
              register={register}
              errors={errors}
              required
              options={(products.data?.results ?? []).map((product) => ({ value: product.id, label: product.name }))}
            />
            <RhfSelect
              name="adjustment_type"
              label="Adjustment type"
              register={register}
              errors={errors}
              options={[
                { value: 'stock_count', label: 'Stock count' },
                { value: 'damage', label: 'Damaged goods' },
                { value: 'correction', label: 'Stock correction' },
              ]}
            />
            <RhfInput name="quantity_delta" label="Quantity change" register={register} errors={errors} required />
          </div>
          <RhfTextarea name="reason" label="Reason" register={register} errors={errors} required />
          <Button type="submit" loading={isSubmitting || createAdjustment.isPending}>
            Apply adjustment
          </Button>
        </form>
      </Card>
      <QueryState query={adjustments} loadingLabel="Loading adjustments">
        <Card title="Adjustment history">
          <DataTable
            columns={columns}
            rows={adjustments.data?.results ?? []}
            caption="Stock adjustments"
            emptyMessage="No adjustments have been recorded."
          />
          <div className="mt-4">
            <PaginationControls
              page={page}
              count={adjustments.data?.count ?? 0}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </Card>
      </QueryState>
    </div>
  )
}
