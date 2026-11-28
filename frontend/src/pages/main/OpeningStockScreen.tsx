import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useCreateOpeningStock } from '../../api/inventory'
import { useProducts } from '../../api/products'
import { FormErrorSummary, RhfInput, RhfSelect, RhfTextarea } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, useToast } from '../../components/ui'

const schema = z.object({
  product: z.string().min(1, 'Choose a product.'),
  quantity: z.string().regex(/^\d+(\.\d{1,3})?$/, 'Enter a valid quantity.'),
  unit_cost: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid unit cost.'),
  note: z.string().optional(),
})

type Values = z.infer<typeof schema>

export function OpeningStockScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const products = useProducts({ page_size: 200, is_active: 'true' })
  const createOpeningStock = useCreateOpeningStock()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { product: '', quantity: '', unit_cost: '0', note: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createOpeningStock.mutateAsync(values)
      toast.notify('Opening stock recorded.')
      navigate('/app/inventory')
    } catch {
      toast.notify('We could not record this opening stock. Check the details and try again.')
    }
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title="Record opening stock"
        description="Set the starting quantity and unit cost before daily stock movements begin."
      />
      <Card>
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <FormErrorSummary error={createOpeningStock.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <RhfSelect
              name="product"
              label="Product"
              register={register}
              errors={errors}
              required
              options={(products.data?.results ?? []).map((product) => ({
                value: product.id,
                label: `${product.name} (${product.sku})`,
              }))}
            />
            <RhfInput name="quantity" label="Opening quantity" register={register} errors={errors} required />
            <RhfInput name="unit_cost" label="Unit cost" register={register} errors={errors} required />
          </div>
          <RhfTextarea name="note" label="Note (optional)" register={register} errors={errors} />
          <Button type="submit" loading={isSubmitting || createOpeningStock.isPending}>
            Record opening stock
          </Button>
        </form>
      </Card>
    </div>
  )
}
