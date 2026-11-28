import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCreateSupplier, useSuppliers } from '../../api/suppliers'
import { FormErrorSummary, PaginationControls, QueryState, RhfInput } from '../../components/common'
import { ListPage } from '../../components/screens'
import { Button, Card, Input, StatusPill, useToast, type Column } from '../../components/ui'
import type { Supplier } from '../../types/api'

const pageSize = 20

const schema = z.object({
  name: z.string().min(2, 'Supplier name is required.'),
  phone: z.string().min(7, 'Enter a valid phone number.'),
  contact_name: z.string().optional(),
  email: z.union([z.literal(''), z.email('Enter a valid email address.')]),
  address: z.string().optional(),
  payment_terms: z.string().optional(),
})

type Values = z.infer<typeof schema>

export function SupplierListScreen() {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const suppliers = useSuppliers({ page, page_size: pageSize, search })
  const createSupplier = useCreateSupplier()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', contact_name: '', email: '', address: '', payment_terms: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createSupplier.mutateAsync(values)
      toast.notify('Supplier added.')
      reset({ name: '', phone: '', contact_name: '', email: '', address: '', payment_terms: '' })
      setShowForm(false)
    } catch {
      toast.notify('We could not add this supplier.')
    }
  })

  const columns: Column<Supplier>[] = [
    { key: 'name', label: 'Supplier' },
    { key: 'contact_name', label: 'Contact' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => <StatusPill variant={row.is_active ? 'success' : 'neutral'}>{row.is_active ? 'Active' : 'Inactive'}</StatusPill>,
    },
  ]

  return (
    <QueryState query={suppliers} loadingLabel="Loading suppliers">
      <ListPage
        title="Suppliers"
        description="Manage supplier contacts and payment terms."
        columns={columns}
        rows={suppliers.data?.results ?? []}
        caption="Supplier records"
        emptyMessage="No suppliers found. Add a supplier to record purchases."
        action={{
          label: showForm ? 'Close form' : 'Add supplier',
          variant: showForm ? 'secondary' : 'primary',
          onClick: () => setShowForm((open) => !open),
        }}
        pagination={
          <PaginationControls
            page={page}
            count={suppliers.data?.count ?? 0}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        }
      >
        <Input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search suppliers"
          aria-label="Search suppliers"
        />
        {showForm ? (
          <Card title="New supplier" className="mt-4">
            <form noValidate onSubmit={onSubmit} className="space-y-4">
              <FormErrorSummary error={createSupplier.error} />
              <div className="grid gap-4 sm:grid-cols-2">
                <RhfInput name="name" label="Supplier name" register={register} errors={errors} required />
                <RhfInput name="phone" label="Phone number" register={register} errors={errors} required />
                <RhfInput name="contact_name" label="Contact name" register={register} errors={errors} />
                <RhfInput name="email" label="Email address" type="email" register={register} errors={errors} />
                <RhfInput name="address" label="Address" register={register} errors={errors} />
                <RhfInput name="payment_terms" label="Payment terms" register={register} errors={errors} />
              </div>
              <Button type="submit" loading={isSubmitting || createSupplier.isPending}>
                Save supplier
              </Button>
            </form>
          </Card>
        ) : null}
      </ListPage>
    </QueryState>
  )
}
