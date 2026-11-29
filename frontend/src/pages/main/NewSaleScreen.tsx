import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm } from 'react-hook-form'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useBusiness } from '../../api/businesses'
import { useCustomers } from '../../api/customers'
import { useProducts } from '../../api/products'
import { useCreateSale } from '../../api/sales'
import { FormErrorSummary, OfflineStockNotice, RhfInput, RhfSelect } from '../../components/common'
import { Button, Card, Icon, useToast } from '../../components/ui'
import { PageHeader } from '../../components/screens'
import { idempotencyKey } from '../../lib/format'
import { APIError } from '../../lib/apiClient'
import { useOfflineSync } from '../../offline/offlineContext'
import {
  OfflineStockError,
  getCachedBusiness,
  getCachedCustomers,
  getCachedProducts,
  recordOfflineSale,
} from '../../offline/store'
import { isStockSnapshotStale } from '../../offline/stock'
import type { CachedCustomer, CachedProduct } from '../../offline/types'

const amount = z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount.')

const schema = z.object({
  customer: z.string().optional(),
  items: z
    .array(
      z.object({
        product: z.string().min(1, 'Choose a product.'),
        quantity: z.string().regex(/^\d+(\.\d{1,3})?$/, 'Enter a valid quantity.'),
        unit_price: amount,
      }),
    )
    .min(1, 'Add at least one product.'),
  payments: z.array(
    z.object({
      amount: z.union([z.literal(''), amount]),
      method: z.string(),
    }),
  ),
  discount_amount: amount,
  tax_amount: amount,
  notes: z.string().optional(),
})

type Values = z.infer<typeof schema>

export function NewSaleScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const { isOnline } = useOfflineSync()
  const business = useBusiness()
  const products = useProducts({ page_size: 200, is_active: 'true' })
  const [cachedProducts, setCachedProducts] = useState<CachedProduct[]>([])
  const [cachedCustomers, setCachedCustomers] = useState<CachedCustomer[]>([])
  const [cachedCurrency, setCachedCurrency] = useState('NGN')
  const [cachedBusinessId, setCachedBusinessId] = useState('local-business')
  const [stockNotice, setStockNotice] = useState<{ stale: boolean; lastCapturedAt?: string }>({ stale: false })
  const [conflictMessage, setConflictMessage] = useState<string | null>(null)
  const customers = useCustomers({ page_size: 200, is_active: 'true' })
  const createSale = useCreateSale()
  const key = useMemo(() => idempotencyKey('sale'), [])
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      customer: '',
      items: [{ product: '', quantity: '1', unit_price: '0' }],
      payments: [{ amount: '', method: 'cash' }],
      discount_amount: '0',
      tax_amount: '0',
      notes: '',
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const { fields: paymentFields, append: appendPayment, remove: removePayment } = useFieldArray({ control, name: 'payments' })

  useEffect(() => {
    if (isOnline) {
      setStockNotice({ stale: false })
      return
    }
    void getCachedProducts(business.data?.id).then((products) => {
      setCachedProducts(products)
      const captured = products.map((product) => product.stockCapturedAt).filter(Boolean).sort()[0]
      setStockNotice({
        stale: products.length > 0 && isStockSnapshotStale(captured ?? ''),
        lastCapturedAt: captured,
      })
    })
    void getCachedCustomers(business.data?.id).then(setCachedCustomers)
    void getCachedBusiness().then((cached) => {
      if (cached?.currency) setCachedCurrency(cached.currency)
      if (cached?.id) setCachedBusinessId(cached.id)
    })
  }, [business.data?.id, isOnline])

  const onSubmit = handleSubmit(async (values) => {
    const payments = values.payments
      .filter((payment) => Number(payment.amount || '0') > 0)
      .map((payment, index) => ({
        amount: payment.amount as string,
        method: payment.method || 'cash',
        idempotency_key: `${key}-payment-${index}`,
      }))
    const payload = {
      customer: values.customer || undefined,
      items: values.items.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
      payments,
      discount_amount: values.discount_amount,
      tax_amount: values.tax_amount,
      currency: isOnline ? business.data?.currency ?? 'NGN' : cachedCurrency,
      notes: values.notes,
      reference: `S-${key.slice(-8).toUpperCase()}`,
      idempotency_key: key,
    }
    const queueOffline = async () => {
      try {
        await recordOfflineSale(business.data?.id ?? cachedBusinessId, payload)
        setConflictMessage(null)
        toast.notify('Sale saved on this device. It is pending synchronisation.')
        navigate('/app/synchronization')
      } catch (error) {
        const message = error instanceof Error ? error.message : 'This sale could not be queued.'
        setConflictMessage(message)
        toast.notify(message)
      }
    }
    if (!isOnline) {
      await queueOffline()
      return
    }
    try {
      const sale = await createSale.mutateAsync(payload)
      setConflictMessage(null)
      navigate(`/app/sales/${sale.id}`)
    } catch (error) {
      if (error instanceof APIError && error.status === 0) {
        await queueOffline()
        return
      }
      if (error instanceof OfflineStockError) {
        setConflictMessage(error.message)
        return
      }
      const message =
        error instanceof APIError && error.status === 409
          ? 'Stock changed before the sale was confirmed. Review stock and try again.'
          : error instanceof Error
            ? error.message
            : 'We could not record this sale.'
      setConflictMessage(message)
      toast.notify(message)
    }
  })

  const availableProducts = isOnline ? products.data?.results ?? [] : cachedProducts
  const productOptions = availableProducts.map((product) => {
    const stock = 'localStock' in product && product.localStock !== undefined ? product.localStock : product.stock_quantity
    return {
      value: product.id,
      label: `${product.name} (${stock} in stock, ${product.selling_price})`,
    }
  })
  const availableCustomers = isOnline ? customers.data?.results ?? [] : cachedCustomers
  const customerOptions = availableCustomers.map((customer) => ({
    value: customer.id,
    label: customer.name,
  }))

  return (
    <div className="space-y-5">
      <PageHeader
        title="New sale"
        description="Record one or more products and any payment received at the point of sale."
      />
      {!isOnline || conflictMessage ? (
        <OfflineStockNotice
          stale={stockNotice.stale}
          conflictMessage={conflictMessage}
          lastCapturedAt={stockNotice.lastCapturedAt}
        />
      ) : null}
      <Card>
        <form noValidate onSubmit={onSubmit} className="space-y-5">
        <FormErrorSummary error={createSale.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <RhfSelect name="customer" label="Customer (optional)" register={register} errors={errors} options={customerOptions} />
          <RhfInput name="discount_amount" label="Discount" register={register} errors={errors} />
          <RhfInput name="tax_amount" label="Tax" register={register} errors={errors} />
        </div>

        <Card title="Items" description="Product, quantity, and selling price">
          <div className="space-y-4">
            {fields.map((field, index) => (
              <div key={field.id} className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
                <RhfSelect
                  name={`items.${index}.product`}
                  label={`Product ${index + 1}`}
                  register={register}
                  errors={errors}
                  options={productOptions}
                  required
                />
                <RhfInput
                  name={`items.${index}.quantity`}
                  label="Quantity"
                  register={register}
                  errors={errors}
                  required
                />
                <RhfInput
                  name={`items.${index}.unit_price`}
                  label="Unit price"
                  register={register}
                  errors={errors}
                  required
                />
                <button
                  type="button"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                  aria-label={`Remove item ${index + 1}`}
                  className="mt-7 flex h-11 w-11 items-center justify-center rounded-lg text-error hover:bg-error/10 disabled:opacity-40"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
            ))}
            <Button variant="secondary" onClick={() => append({ product: '', quantity: '1', unit_price: '0' })}>
              <Icon name="plus" size={16} />
              Add item
            </Button>
          </div>
        </Card>

        <Card title="Payments" description="Leave amounts blank for a credit sale. Add another payment if the customer paid in parts.">
          <div className="space-y-4">
            {paymentFields.map((field, index) => (
              <div key={field.id} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
                <RhfInput
                  name={`payments.${index}.amount`}
                  label={`Payment ${index + 1} amount`}
                  register={register}
                  errors={errors}
                />
                <RhfSelect
                  name={`payments.${index}.method`}
                  label={`Payment ${index + 1} method`}
                  register={register}
                  errors={errors}
                  options={[
                    { value: 'cash', label: 'Cash' },
                    { value: 'bank_transfer', label: 'Bank transfer' },
                    { value: 'pos', label: 'POS' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
                <button
                  type="button"
                  onClick={() => removePayment(index)}
                  disabled={paymentFields.length === 1}
                  aria-label={`Remove payment ${index + 1}`}
                  className="mt-7 flex h-11 w-11 items-center justify-center rounded-lg text-error hover:bg-error/10 disabled:opacity-40"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
            ))}
            <Button type="button" onClick={() => appendPayment({ amount: '', method: 'cash' })}>
              <Icon name="plus" size={16} />
              Add payment
            </Button>
          </div>
        </Card>

        <RhfInput name="notes" label="Notes (optional)" register={register} errors={errors} />

        <Button type="submit" loading={isSubmitting || createSale.isPending}>
          Record sale
        </Button>
        </form>
      </Card>
    </div>
  )
}
