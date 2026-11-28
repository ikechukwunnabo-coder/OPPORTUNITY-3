import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useRegisterBusiness } from '../../api/businesses'
import { useCreateProduct } from '../../api/products'
import { FormErrorSummary, RhfInput } from '../../components/common'
import { Button, useToast } from '../../components/ui'
import { OnboardingShell } from '../../components/layout/OnboardingShell'
import { idempotencyKey } from '../../lib/format'
import { clearSetup, readSetup } from '../../lib/onboarding'

const schema = z.object({
  productName: z.string().min(2, 'Product name is required.'),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid price.'),
  stock: z.string().regex(/^\d+$/, 'Enter a valid whole number.'),
})

type Values = z.infer<typeof schema>

export function InitialProductSetupScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const setup = readSetup()
  const registerBusiness = useRegisterBusiness()
  const createProduct = useCreateProduct()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { productName: '', price: '', stock: '0' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerBusiness.mutateAsync({
        name: setup.businessName ?? 'My business',
        currency: setup.currency ?? 'NGN',
        timezone: setup.timezone ?? 'Africa/Lagos',
        business_type: setup.businessType ?? 'General retail',
        email: setup.email ?? '',
        phone: setup.phone ?? '',
        address: setup.address ?? '',
      })
      await createProduct.mutateAsync({
        name: values.productName,
        sku: idempotencyKey('SKU').slice(-12).toUpperCase(),
        selling_price: values.price,
        cost_price: '0',
        stock_quantity: values.stock,
        reorder_level: '10',
        unit: 'piece',
        track_inventory: true,
        is_active: true,
      })
      clearSetup()
      toast.notify('Your workspace is ready.')
      navigate('/app/dashboard')
    } catch {
      toast.notify('Setup could not be completed. Check your details and try again.')
    }
  })

  const isBusy = isSubmitting || registerBusiness.isPending || createProduct.isPending

  return (
    <OnboardingShell
      title="Add your first product"
      description="You can add the rest later. This product will be saved to your workspace."
      step={{ current: 5, total: 5, label: 'Initial product setup' }}
    >
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <FormErrorSummary error={registerBusiness.error ?? createProduct.error} />
        <RhfInput name="productName" label="Product name" placeholder="Ankara wax print" register={register} errors={errors} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <RhfInput name="price" label="Selling price" type="number" placeholder="8500" register={register} errors={errors} required />
          <RhfInput name="stock" label="Starting stock" type="number" register={register} errors={errors} required />
        </div>
        <div className="flex justify-between border-t border-line pt-4">
          <Button variant="secondary" onClick={() => navigate('/onboarding/currency')}>
            Back
          </Button>
          <Button type="submit" loading={isBusy}>
            Finish setup
          </Button>
        </div>
      </form>
    </OnboardingShell>
  )
}
