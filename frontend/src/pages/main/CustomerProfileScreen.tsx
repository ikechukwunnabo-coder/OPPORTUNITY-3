import { useEffect, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useParams } from 'react-router-dom'
import { z } from 'zod'
import { useBusiness } from '../../api/businesses'
import { useCustomer, useCustomerBalance, useCustomerHistory, useRecordRepayment, useUpdateCustomer } from '../../api/customers'
import { FormErrorSummary, QueryState, RhfInput, RhfSelect } from '../../components/common'
import { DetailPage } from '../../components/screens'
import { Button, Card, DataTable, useToast, type Column } from '../../components/ui'
import { formatDate, formatMoney, idempotencyKey } from '../../lib/format'
import type { Payment } from '../../types/api'

const repaymentSchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount.'),
  method: z.string().min(1, 'Choose a payment method.'),
  payment_date: z.string().min(1, 'Choose a date.'),
  reference: z.string().optional(),
})

const editSchema = z.object({
  name: z.string().min(2, 'Customer name is required.'),
  phone: z.string().min(7, 'Enter a valid phone number.'),
  email: z.union([z.literal(''), z.email('Enter a valid email address.')]),
  address: z.string().optional(),
})

type RepaymentValues = z.infer<typeof repaymentSchema>
type EditValues = z.infer<typeof editSchema>

const saleColumns: Column<{ id: string; reference: string; sale_date: string; status: string; total_amount: string; paid_amount: string }>[] = [
  { key: 'reference', label: 'Sale' },
  { key: 'sale_date', label: 'Date', render: (row) => formatDate(row.sale_date) },
  { key: 'status', label: 'Status' },
  { key: 'total_amount', label: 'Total', align: 'right' },
  { key: 'paid_amount', label: 'Paid', align: 'right' },
]

const paymentColumns: Column<Payment>[] = [
  { key: 'method', label: 'Method' },
  { key: 'reference', label: 'Reference' },
  { key: 'payment_date', label: 'Date', render: (row) => formatDate(row.payment_date) },
  { key: 'amount', label: 'Amount', align: 'right' },
]

export function CustomerProfileScreen() {
  const { id = '' } = useParams()
  const toast = useToast()
  const business = useBusiness()
  const customer = useCustomer(id)
  const balance = useCustomerBalance(id)
  const history = useCustomerHistory(id)
  const recordRepayment = useRecordRepayment()
  const updateCustomer = useUpdateCustomer()
  const currency = business.data?.currency ?? 'NGN'
  const key = useMemo(() => idempotencyKey('repayment'), [])

  const repayment = useForm<RepaymentValues>({
    resolver: zodResolver(repaymentSchema),
    defaultValues: { amount: '', method: 'cash', payment_date: new Date().toISOString().slice(0, 10), reference: '' },
  })
  const edit = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', phone: '', email: '', address: '' },
  })

  useEffect(() => {
    if (!customer.data) return
    edit.reset({
      name: customer.data.name ?? '',
      phone: customer.data.phone ?? '',
      email: customer.data.email ?? '',
      address: customer.data.address ?? '',
    })
  }, [customer.data, edit])

  const onRepay = repayment.handleSubmit(async (values) => {
    try {
      await recordRepayment.mutateAsync({
        id,
        payload: {
          amount: values.amount,
          method: values.method,
          payment_date: values.payment_date,
          reference: values.reference || `R-${key.slice(-8).toUpperCase()}`,
          idempotency_key: key,
          currency,
        },
      })
      toast.notify('Repayment recorded.')
      repayment.reset({ amount: '', method: 'cash', payment_date: new Date().toISOString().slice(0, 10), reference: '' })
    } catch {
      toast.notify('We could not record this repayment.')
    }
  })

  const onUpdate = edit.handleSubmit(async (values) => {
    try {
      await updateCustomer.mutateAsync({ id, payload: values })
      toast.notify('Customer updated.')
    } catch {
      toast.notify('We could not update this customer.')
    }
  })

  return (
    <QueryState query={customer} loadingLabel="Loading customer">
      <DetailPage
        title="Customer profile"
        description={customer.data?.name ?? 'Customer record'}
        facts={[
          { label: 'Phone', value: customer.data?.phone ?? '-' },
          { label: 'Email', value: customer.data?.email ?? '-' },
          { label: 'Credit limit', value: formatMoney(customer.data?.credit_limit ?? '0', currency) },
          { label: 'Balance', value: formatMoney(balance.data?.balance_amount ?? '0', currency) },
        ]}
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Record repayment">
            <form noValidate onSubmit={onRepay} className="space-y-4">
              <FormErrorSummary error={recordRepayment.error} />
              <div className="grid gap-4 sm:grid-cols-2">
                <RhfInput name="amount" label="Amount" register={repayment.register} errors={repayment.formState.errors} required />
                <RhfInput name="payment_date" label="Payment date" type="date" register={repayment.register} errors={repayment.formState.errors} required />
                <RhfSelect
                  name="method"
                  label="Method"
                  register={repayment.register}
                  errors={repayment.formState.errors}
                  required
                  options={[
                    { value: 'cash', label: 'Cash' },
                    { value: 'bank_transfer', label: 'Bank transfer' },
                    { value: 'pos', label: 'POS' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
                <RhfInput name="reference" label="Reference" register={repayment.register} errors={repayment.formState.errors} />
              </div>
              <Button type="submit" loading={recordRepayment.isPending}>
                Record repayment
              </Button>
            </form>
          </Card>
          <Card title="Edit details">
            <form noValidate onSubmit={onUpdate} className="space-y-4">
              <FormErrorSummary error={updateCustomer.error} />
              <RhfInput name="name" label="Customer name" register={edit.register} errors={edit.formState.errors} required />
              <RhfInput name="phone" label="Phone number" register={edit.register} errors={edit.formState.errors} required />
              <RhfInput name="email" label="Email address" type="email" register={edit.register} errors={edit.formState.errors} />
              <RhfInput name="address" label="Address" register={edit.register} errors={edit.formState.errors} />
              <Button type="submit" loading={updateCustomer.isPending}>
                Save changes
              </Button>
            </form>
          </Card>
        </div>
        <Card title="Sales history">
          <DataTable
            columns={saleColumns}
            rows={history.data?.sales ?? []}
            caption="Customer sales"
            emptyMessage="No sales recorded for this customer."
          />
        </Card>
        <Card title="Payment history">
          <DataTable
            columns={paymentColumns}
            rows={history.data?.payments ?? []}
            caption="Customer payments"
            emptyMessage="No payments recorded for this customer."
          />
        </Card>
      </DetailPage>
    </QueryState>
  )
}
