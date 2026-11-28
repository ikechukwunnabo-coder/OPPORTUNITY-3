import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useProductCategories } from '../../api/products'
import { Button, Card } from '../ui'
import { FormErrorSummary } from './FormErrorSummary'
import { RhfInput, RhfSelect, RhfTextarea } from './RhfFields'
import { productSchema, type ProductFormValues } from './productFormSchema'

type ProductFormProps = {
  defaultValues?: Partial<ProductFormValues>
  submitLabel: string
  isPending: boolean
  error?: unknown
  onSubmit: (values: ProductFormValues) => void | Promise<void>
}

export function ProductForm({ defaultValues, submitLabel, isPending, error, onSubmit }: ProductFormProps) {
  const categories = useProductCategories()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      sku: '',
      category: '',
      unit: 'piece',
      selling_price: '0',
      cost_price: '0',
      stock_quantity: '0',
      reorder_level: '10',
      track_inventory: 'true',
      is_active: 'true',
      description: '',
      ...defaultValues,
    },
  })

  return (
    <Card>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormErrorSummary error={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <RhfInput name="name" label="Product name" register={register} errors={errors} required />
          <RhfInput name="sku" label="SKU" register={register} errors={errors} />
          <RhfSelect
            name="category"
            label="Category"
            register={register}
            errors={errors}
            options={(categories.data?.results ?? []).map((category) => ({ value: category.id, label: category.name }))}
          />
          <RhfInput name="unit" label="Unit" register={register} errors={errors} required />
          <RhfInput name="selling_price" label="Selling price" register={register} errors={errors} required />
          <RhfInput name="cost_price" label="Cost price" register={register} errors={errors} />
          <RhfInput name="stock_quantity" label="Stock quantity" register={register} errors={errors} required />
          <RhfInput name="reorder_level" label="Reorder level" register={register} errors={errors} />
          <RhfSelect
            name="track_inventory"
            label="Track inventory"
            register={register}
            errors={errors}
            options={[
              { value: 'true', label: 'Yes' },
              { value: 'false', label: 'No' },
            ]}
          />
          <RhfSelect
            name="is_active"
            label="Status"
            register={register}
            errors={errors}
            options={[
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ]}
          />
        </div>
        <RhfTextarea name="description" label="Description" register={register} errors={errors} />
        <Button type="submit" loading={isSubmitting || isPending}>
          {submitLabel}
        </Button>
      </form>
    </Card>
  )
}
