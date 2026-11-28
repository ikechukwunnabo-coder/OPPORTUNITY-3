export type StatusVariant = 'neutral' | 'success' | 'warning' | 'error' | 'gold'

export function statusVariant(status: string): StatusVariant {
  const value = status.toLowerCase()
  if (['paid', 'healthy', 'clear', 'in stock', 'delivered', 'active', 'recorded'].includes(value)) return 'success'
  if (['part-paid', 'low stock', 'owes', 'pending', 'reorder'].includes(value)) return 'warning'
  if (['out of stock', 'blocked', 'failed'].includes(value)) return 'error'
  if (['preview', 'draft'].includes(value)) return 'gold'
  return 'neutral'
}