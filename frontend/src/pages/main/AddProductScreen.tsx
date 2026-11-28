import { useNavigate } from 'react-router-dom'
import { useCreateProduct } from '../../api/products'
import { ProductForm } from '../../components/common/ProductForm'
import type { ProductFormValues } from '../../components/common/productFormSchema'
import { PageHeader } from '../../components/screens'
import { useToast } from '../../components/ui'

export function AddProductScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const createProduct = useCreateProduct()

  const onSubmit = async (values: ProductFormValues) => {
    try {
      const product = await createProduct.mutateAsync({
        name: values.name,
        sku: values.sku,
        category: values.category || undefined,
        unit: values.unit,
        selling_price: values.selling_price,
        cost_price: values.cost_price,
        stock_quantity: values.stock_quantity,
        reorder_level: values.reorder_level,
        track_inventory: values.track_inventory === 'true',
        is_active: values.is_active === 'true',
        description: values.description,
      })
      toast.notify('Product added.')
      navigate(`/app/products/${product.id}/edit`)
    } catch {
      toast.notify('We could not add this product. Check the details and try again.')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Add product" description="Create a product with price, unit, and starting stock." />
      <ProductForm submitLabel="Add product" isPending={createProduct.isPending} error={createProduct.error} onSubmit={onSubmit} />
    </div>
  )
}
