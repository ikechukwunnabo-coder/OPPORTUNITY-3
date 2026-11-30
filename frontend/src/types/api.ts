export type Paginated<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type User = {
  id: string
  email: string
  username: string
  phone?: string
  email_verified: boolean
  terms_accepted?: boolean
  privacy_accepted?: boolean
  terms_accepted_at?: string | null
  privacy_accepted_at?: string | null
}

export type LoginResponse = {
  token: string
  user: User
}

export type Business = {
  id: string
  name: string
  slug: string
  business_type?: string
  registration_number?: string
  email?: string
  phone?: string
  address?: string
  currency: string
  timezone: string
  is_active: boolean
}

export type BusinessSettings = {
  id: string
  business: string
  low_stock_threshold: number
  tax_enabled: boolean
  tax_rate: string
  receipt_footer: string
  invoice_prefix: string
  brand_primary_color: string
  brand_accent_color: string
  currency: string
  timezone: string
}

export type SubscriptionPlanSummary = {
  id: string
  code: string
  name: string
  description: string
  monthly_price: string
  annual_price: string
  currency: string
  max_users: number
  max_products: number
  features: string[]
}

export type SubscriptionStatus = {
  business: string
  has_subscription: boolean
  plan: SubscriptionPlanSummary | null
  status: string
  starts_at: string | null
  expires_at: string | null
  is_active: boolean
  days_remaining: number
}

export type ProductCategory = {
  id: string
  business: string
  parent: string | null
  name: string
  description?: string
  is_active: boolean
}

export type Product = {
  id: string
  business: string
  category: string | null
  name: string
  sku: string
  barcode?: string
  description?: string
  unit: string
  selling_price: string
  cost_price: string
  stock_quantity: string
  reorder_level: string
  track_inventory: boolean
  is_active: boolean
}

export type Payment = {
  id: string
  business: string
  sale: string | null
  purchase: string | null
  customer: string | null
  supplier: string | null
  payment_type: string
  direction: 'in' | 'out'
  method: string
  amount: string
  currency: string
  reference: string
  idempotency_key?: string
  payment_date: string
  recorded_by?: string | null
}

export type SaleItem = {
  id: string
  product: string
  product_name: string
  quantity: string
  unit_price: string
  unit_cost: string
  discount_amount: string
  line_total: string
}

export type Sale = {
  id: string
  business: string
  customer: string | null
  reference: string
  idempotency_key?: string
  sale_date: string
  status: 'draft' | 'completed' | 'voided'
  currency: string
  subtotal_amount: string
  discount_amount: string
  tax_amount: string
  total_amount: string
  paid_amount: string
  balance_amount: string
  notes?: string
  items: SaleItem[]
  payments: Payment[]
}

export type Customer = {
  id: string
  business: string
  name: string
  phone: string
  email?: string
  address?: string
  credit_limit: string
  is_active: boolean
}

export type CustomerBalance = {
  balance: string
  balance_amount: string
  customer: string
  credit_limit: string
}

export type CustomerHistory = {
  sales: Array<Pick<Sale, 'id' | 'reference' | 'sale_date' | 'status' | 'total_amount' | 'paid_amount'>>
  payments: Payment[]
}

export type Supplier = {
  id: string
  business: string
  name: string
  contact_name?: string
  phone: string
  email?: string
  address?: string
  payment_terms?: string
  is_active: boolean
}

export type Purchase = {
  id: string
  business: string
  supplier: string | null
  reference: string
  purchase_date: string
  status: string
  currency: string
  subtotal_amount: string
  tax_amount: string
  total_amount: string
  amount_paid: string
  balance_amount: string
  notes?: string
  items: Array<{ id: string; product: string; product_name: string; quantity: string; unit_cost: string; line_total: string }>
  payments: Payment[]
}

export type Expense = {
  id: string
  business: string
  category: string | null
  description: string
  amount: string
  currency: string
  expense_date: string
  payment_method?: string
  reference?: string
  recorded_by?: string | null
}

export type ExpenseCategory = {
  id: string
  business: string
  name: string
  description?: string
}

export type InventoryAdjustment = {
  id: string
  business: string
  product: string
  adjustment_type: string
  quantity_delta: string
  reason: string
  status: string
  applied_at: string | null
}

export type InventoryMovement = {
  id: string
  business: string
  product: string
  movement_type: string
  quantity: string
  unit_cost: string
  reference: string
  movement_date: string
  note?: string
}

export type SalesSummary = {
  sales_count: number
  gross_sales: string
  discounts: string
  item_discounts: string
  sale_discounts: string
  tax: string
  net_sales: string
  total_billed: string
  payments_received: string
  outstanding: string
}

export type ExpenseSummary = {
  expense_count: number
  operating_expenses: string
}

export type InventorySummary = {
  product_count: number
  inventory_value: string
  low_stock_count: number
  low_stock_products: Array<{
    id: string
    name: string
    stock: string
    reorder_level: string
  }>
}

export type CustomerDebtsReport = {
  customers_with_debt: number
  total_outstanding: string
  rows: Array<{ customer_id: string; customer: string; balance: string }>
}

export type ProfitAndLossReport = {
  gross_sales: string
  discounts: string
  tax: string
  total_billed: string
  revenue: string
  cost_of_goods_sold: string
  gross_profit: string
  operating_expenses: string
  operating_profit: string
  owner_contributions: string
  owner_withdrawals: string
}

export type RecentTransaction = {
  type: 'sale' | 'payment' | 'expense'
  id: string
  reference: string
  date: string
  amount: string
  status?: string | null
  payment_type?: string
  description?: string
}

export type DashboardReport = {
  today_sales: string
  month_sales: string
  month_expenses: string
  gross_profit: string
  operating_profit: string
  outstanding_customer_debt: string
  inventory_valuation: string
  low_stock_count: number
  recent_transactions: RecentTransaction[]
}

export type ListParams = {
  page?: number
  page_size?: number
  search?: string
  ordering?: string
  [key: string]: string | number | undefined
}
