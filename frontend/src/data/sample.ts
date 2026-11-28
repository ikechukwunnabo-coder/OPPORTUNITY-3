export type SampleProduct = {
  id: string
  name: string
  category: string
  price: string
  stock: string
  status: string
}

export type SampleSale = {
  id: string
  date: string
  customer: string
  items: string
  total: string
  status: string
}

export type SampleExpense = {
  id: string
  date: string
  category: string
  description: string
  amount: string
  status: string
}

export type SampleCustomer = {
  id: string
  name: string
  phone: string
  sales: string
  balance: string
  status: string
}

export type SampleSupplier = {
  id: string
  name: string
  contact: string
  products: string
  status: string
}

export type SamplePurchase = {
  id: string
  date: string
  supplier: string
  items: string
  total: string
  status: string
}

export type SampleInventory = {
  id: string
  product: string
  inStock: string
  reorder: string
  location: string
  status: string
}

export type SampleDebt = {
  id: string
  customer: string
  amount: string
  due: string
  status: string
}

export const sampleProducts: SampleProduct[] = [
  { id: 'p-1001', name: 'Ankara wax print', category: 'Fabric', price: 'NGN 8,500', stock: '42', status: 'In stock' },
  { id: 'p-1002', name: 'Leather handbag', category: 'Bags', price: 'NGN 24,000', stock: '8', status: 'Low stock' },
  { id: 'p-1003', name: 'Cotton blouse', category: 'Clothing', price: 'NGN 6,200', stock: '31', status: 'In stock' },
  { id: 'p-1004', name: 'Beaded sandals', category: 'Footwear', price: 'NGN 11,000', stock: '0', status: 'Out of stock' },
  { id: 'p-1005', name: 'Gold-plated earrings', category: 'Jewellery', price: 'NGN 15,500', stock: '17', status: 'In stock' },
]

export const sampleSales: SampleSale[] = [
  { id: 's-2001', date: '12 Nov 2026', customer: 'Ada Okafor', items: '3 items', total: 'NGN 38,700', status: 'Paid' },
  { id: 's-2002', date: '12 Nov 2026', customer: 'Tunde Bello', items: '2 items', total: 'NGN 32,000', status: 'Part-paid' },
  { id: 's-2003', date: '11 Nov 2026', customer: 'Ngozi Eze', items: '5 items', total: 'NGN 54,200', status: 'Paid' },
  { id: 's-2004', date: '10 Nov 2026', customer: 'Walk-in customer', items: '1 item', total: 'NGN 8,500', status: 'Paid' },
]

export const sampleExpenses: SampleExpense[] = [
  { id: 'e-3001', date: '12 Nov 2026', category: 'Transport', description: 'Market pickup', amount: 'NGN 4,000', status: 'Recorded' },
  { id: 'e-3002', date: '11 Nov 2026', category: 'Rent', description: 'Shop rent contribution', amount: 'NGN 60,000', status: 'Recorded' },
  { id: 'e-3003', date: '09 Nov 2026', category: 'Utilities', description: 'Generator fuel', amount: 'NGN 12,500', status: 'Recorded' },
]

export const sampleCustomers: SampleCustomer[] = [
  { id: 'c-4001', name: 'Ada Okafor', phone: '0803 111 2244', sales: '12', balance: 'NGN 0', status: 'Clear' },
  { id: 'c-4002', name: 'Tunde Bello', phone: '0805 442 7788', sales: '7', balance: 'NGN 16,000', status: 'Owes' },
  { id: 'c-4003', name: 'Ngozi Eze', phone: '0812 900 3311', sales: '19', balance: 'NGN 0', status: 'Clear' },
]

export const sampleSuppliers: SampleSupplier[] = [
  { id: 'sup-5001', name: 'Iya Balance Fabrics', contact: '0802 771 9001', products: 'Fabric, Laces', status: 'Active' },
  { id: 'sup-5002', name: 'Lagos Leather Works', contact: '0809 332 1188', products: 'Bags, Belts', status: 'Active' },
  { id: 'sup-5003', name: 'Zaria Beads Co.', contact: '0813 550 7742', products: 'Jewellery', status: 'Pending' },
]

export const samplePurchases: SamplePurchase[] = [
  { id: 'pur-6001', date: '10 Nov 2026', supplier: 'Iya Balance Fabrics', items: '12 rolls', total: 'NGN 84,000', status: 'Delivered' },
  { id: 'pur-6002', date: '08 Nov 2026', supplier: 'Lagos Leather Works', items: '6 bags', total: 'NGN 96,000', status: 'Pending' },
]

export const sampleInventory: SampleInventory[] = [
  { id: 'inv-7001', product: 'Ankara wax print', inStock: '42', reorder: '20', location: 'Shelf A1', status: 'Healthy' },
  { id: 'inv-7002', product: 'Leather handbag', inStock: '8', reorder: '10', location: 'Shelf B2', status: 'Reorder' },
  { id: 'inv-7003', product: 'Beaded sandals', inStock: '0', reorder: '6', location: 'Store room', status: 'Reorder' },
]

export const sampleDebts: SampleDebt[] = []

export const sampleSalesTrend = [
  { label: 'Mon', value: 42, display: '42k' },
  { label: 'Tue', value: 58, display: '58k' },
  { label: 'Wed', value: 35, display: '35k' },
  { label: 'Thu', value: 71, display: '71k' },
  { label: 'Fri', value: 64, display: '64k' },
  { label: 'Sat', value: 89, display: '89k' },
]

export const sampleProfitTrend = [
  { label: 'Mon', value: 18, display: '18k' },
  { label: 'Tue', value: 24, display: '24k' },
  { label: 'Wed', value: 15, display: '15k' },
  { label: 'Thu', value: 31, display: '31k' },
  { label: 'Fri', value: 27, display: '27k' },
  { label: 'Sat', value: 38, display: '38k' },
]

export const sampleNotice = 'Sample data for design review only. No production records are connected.'