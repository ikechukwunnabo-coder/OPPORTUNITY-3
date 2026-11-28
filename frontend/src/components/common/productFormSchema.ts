import { z } from 'zod'

const amount = z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount.')

export const productSchema = z.object({
  name: z.string().min(2, 'Product name is required.'),
  sku: z.string().optional(),
  category: z.string().optional(),
  unit: z.string().min(1, 'Unit is required.'),
  selling_price: amount,
  cost_price: amount,
  stock_quantity: z.string().regex(/^\d+(\.\d{1,3})?$/, 'Enter a valid quantity.'),
  reorder_level: amount,
  track_inventory: z.enum(['true', 'false']),
  is_active: z.enum(['true', 'false']),
  description: z.string().optional(),
})

export type ProductFormValues = z.infer<typeof productSchema>
