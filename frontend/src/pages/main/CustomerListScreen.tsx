import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useBusiness } from '../../api/businesses'
import { useCreateCustomer, useCustomers } from '../../api/customers'
import { FormErrorSummary, PaginationControls, QueryState, RhfInput } from '../../components/common'
import { ListPage } from '../../components/screens'
import { Button, Card, Input, StatusPill, useToast, type Column } from '../../components/ui'
import { useOfflineSync } from '../../offline/offlineContext'
import { getCachedBusiness, getCachedCustomers, recordOfflineCustomer } from '../../offline/store'
import type { CachedCustomer } from '../../offline/types'
import type { Customer } from '../../types/api'

const pageSize = 20

const schema = z.object({
  name: z.string().min(2, 'Customer name is required.'),
  phone: z.string().min(7, 'Enter a valid phone number.'),
  email: z.union([z.literal(''), z.email('Enter a valid email address.')]),
  address: z.string().optional(),
  credit_limit: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid limit.'),
})

type Values = z.infer<typeof schema>

export function CustomerListScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const { isOnline } = useOfflineSync()
  const business = useBusiness()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [cachedCustomers, setCachedCustomers] = useState<CachedCustomer[]>([])
  const [cachedBusinessId, setCachedBusinessId] = useState('local-business')
  const customers = useCustomers({ page, page_size: pageSize, search })
  const createCustomer = useCreateCustomer()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', email: '', address: '', credit_limit: '0' },
  })

  useEffect(() => {
    if (isOnline) return
    void getCachedCustomers(business.data?.id).then(setCachedCustomers)
    void getCachedBusiness().then((cached) => {
      if (cached?.id) setCachedBusinessId(cached.id)
    })
  }, [business.data?.id, isOnline])

  const onSubmit = handleSubmit(async (values) => {
    if (!isOnline) {
      await recordOfflineCustomer(business.data?.id ?? cachedBusinessId, values)
      toast.notify('Customer saved on this device. The record is pending synchronisation.')
      reset({ name: '', phone: '', email: '', address: '', credit_limit: '0' })
      setShowForm(false)
      return
    }
    try {
      await createCustomer.mutateAsync(values)
      toast.notify('Customer added.')
      reset({ name: '', phone: '', email: '', address: '', credit_limit: '0' })
      setShowForm(false)
    } catch {
      toast.notify('We could not add this customer.')
    }
  })

  const columns: Column<Customer>[] = [
    { key: 'name', label: 'Customer' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'credit_limit', label: 'Credit limit', align: 'right' },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => <StatusPill variant={row.is_active ? 'success' : 'neutral'}>{row.is_active ? 'Active' : 'Inactive'}</StatusPill>,
    },
  ]

  const offlineRows = cachedCustomers.filter((customer) => {
    if (!search) return true
    const term = search.toLowerCase()
    return [customer.name, customer.phone, customer.email ?? ''].some((value) => value.toLowerCase().includes(term))
  })

  const listPage = (rows: Customer[], count: number) => (
    <ListPage
      title="Customers"
      description={isOnline ? 'Manage customer details, credit limits, and debt history.' : 'Offline customer records. New records are queued for synchronisation.'}
      columns={columns}
      rows={rows}
      caption={isOnline ? 'Customer records' : 'Offline customer records'}
      sourceLabel={isOnline ? 'Live' : 'Offline cache'}
      emptyMessage="No customers found. Add a customer to get started."
      action={{
        label: showForm ? 'Close form' : 'Add customer',
        variant: showForm ? 'secondary' : 'primary',
        onClick: () => setShowForm((open) => !open),
      }}
      pagination={<PaginationControls page={page} count={count} pageSize={pageSize} onPageChange={setPage} />}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search by name, phone, or email"
          aria-label="Search customers"
        />
        <Button variant="ghost" onClick={() => navigate('/app/customers/debts')} disabled={!isOnline}>
          View debt records
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {rows.map((customer) => (
          <button
            key={customer.id}
            type="button"
            onClick={() => navigate(`/app/customers/${customer.id}`)}
            disabled={!isOnline}
            className="text-sm font-semibold text-navy underline disabled:opacity-50"
          >
            {customer.name}
          </button>
        ))}
      </div>
      {showForm ? (
        <Card title="New customer" className="mt-4">
          <form noValidate onSubmit={onSubmit} className="space-y-4">
            <FormErrorSummary error={isOnline ? createCustomer.error : null} />
            <div className="grid gap-4 sm:grid-cols-2">
              <RhfInput name="name" label="Customer name" register={register} errors={errors} required />
              <RhfInput name="phone" label="Phone number" register={register} errors={errors} required />
              <RhfInput name="email" label="Email address" type="email" register={register} errors={errors} />
              <RhfInput name="credit_limit" label="Credit limit" register={register} errors={errors} />
              <div className="sm:col-span-2">
                <RhfInput name="address" label="Address" register={register} errors={errors} />
              </div>
            </div>
            <Button type="submit" loading={isSubmitting || createCustomer.isPending}>
              Save customer
            </Button>
          </form>
        </Card>
      ) : null}
    </ListPage>
  )

  if (!isOnline) return listPage(offlineRows, offlineRows.length)

  return (
    <QueryState query={customers} loadingLabel="Loading customers">
      {listPage(customers.data?.results ?? [], customers.data?.count ?? 0)}
    </QueryState>
  )
}
