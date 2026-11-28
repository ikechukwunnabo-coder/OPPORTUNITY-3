import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useBusiness } from '../../api/businesses'
import { useExpenseCategories, useCreateExpense } from '../../api/expenses'
import { FormErrorSummary, RhfInput, RhfSelect } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, useToast } from '../../components/ui'
import { todayISO } from '../../lib/format'
import { APIError } from '../../lib/apiClient'
import { useOfflineSync } from '../../offline/offlineContext'
import { getCachedBusiness, recordOfflineExpense } from '../../offline/store'

const schema = z.object({
  description: z.string().min(3, 'Description is required.'),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount.'),
  category: z.string().optional(),
  expense_date: z.string().min(1, 'Choose a date.'),
  payment_method: z.string().min(1, 'Enter a payment method.'),
  reference: z.string().optional(),
})

type Values = z.infer<typeof schema>

export function AddExpenseScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const { isOnline } = useOfflineSync()
  const business = useBusiness()
  const categories = useExpenseCategories()
  const [cachedCurrency, setCachedCurrency] = useState('NGN')
  const [cachedBusinessId, setCachedBusinessId] = useState('local-business')
  const createExpense = useCreateExpense()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      description: '',
      amount: '',
      category: '',
      expense_date: todayISO(),
      payment_method: 'cash',
      reference: '',
    },
  })

  useEffect(() => {
    if (isOnline) return
    void getCachedBusiness().then((cached) => {
      if (cached?.currency) setCachedCurrency(cached.currency)
      if (cached?.id) setCachedBusinessId(cached.id)
    })
  }, [isOnline])

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      description: values.description,
      amount: values.amount,
      category: values.category || undefined,
      currency: isOnline ? business.data?.currency ?? 'NGN' : cachedCurrency,
      expense_date: values.expense_date,
      payment_method: values.payment_method,
      reference: values.reference,
    }
    const queueOffline = async () => {
      await recordOfflineExpense(business.data?.id ?? cachedBusinessId, payload)
      toast.notify('Expense saved on this device. It is pending synchronisation.')
      navigate('/app/synchronization')
    }
    if (!isOnline) {
      await queueOffline()
      return
    }
    try {
      await createExpense.mutateAsync(payload)
      toast.notify('Expense recorded.')
      navigate('/app/expenses')
    } catch (error) {
      if (error instanceof APIError && error.status === 0) {
        await queueOffline()
        return
      }
      toast.notify('We could not record this expense.')
    }
  })

  return (
    <div className="space-y-5">
      <PageHeader title="Add expense" description="Record an operating cost with its date and payment method." />
      <Card>
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <FormErrorSummary error={createExpense.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <RhfInput name="description" label="Description" register={register} errors={errors} required />
            <RhfInput name="amount" label="Amount" register={register} errors={errors} required />
            <RhfSelect
              name="category"
              label="Category"
              register={register}
              errors={errors}
              options={(categories.data?.results ?? []).map((category) => ({ value: category.id, label: category.name }))}
            />
            <RhfInput name="expense_date" label="Expense date" type="date" register={register} errors={errors} required />
            <RhfInput name="payment_method" label="Payment method" register={register} errors={errors} required />
            <RhfInput name="reference" label="Reference" register={register} errors={errors} />
          </div>
          <Button type="submit" loading={isSubmitting || createExpense.isPending}>
            Record expense
          </Button>
        </form>
      </Card>
    </div>
  )
}
