import { useParams } from 'react-router-dom'
import { useProduct, useUpdateProduct } from '../../api/products'
import { ProductForm } from '../../components/common/ProductForm'
import type { ProductFormValues } from '../../components/common/productFormSchema'
import { QueryState } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { useToast } from '../../components/ui'

export function EditProductScreen() {
  const { id = '' } = useParams()
  const product = useProduct(id)
  const updateProduct = useUpdateProduct()
  const toast = useToast()

  const onSubmit = async (values: ProductFormValues) => {
    try {
      await updateProduct.mutateAsync({
        id,
        payload: {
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
        },
      })
      toast.notify('Product updated.')
    } catch {
      toast.notify('We could not update this product.')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Edit product" description="Update product details, price, and stock settings." />
      <QueryState query={product} loadingLabel="Loading product">
        <ProductForm
          submitLabel="Save changes"
          isPending={updateProduct.isPending}
          error={updateProduct.error}
          onSubmit={onSubmit}
          defaultValues={{
            name: product.data?.name ?? '',
            sku: product.data?.sku ?? '',
            category: product.data?.category ?? '',
            unit: product.data?.unit ?? 'piece',
            selling_price: product.data?.selling_price ?? '0',
            cost_price: product.data?.cost_price ?? '0',
            stock_quantity: product.data?.stock_quantity ?? '0',
            reorder_level: product.data?.reorder_level ?? '10',
            track_inventory: product.data?.track_inventory ? 'true' : 'false',
            is_active: product.data?.is_active ? 'true' : 'false',
            description: product.data?.description ?? '',
          }}
        />
      </QueryState>
    </div>
  )
}
