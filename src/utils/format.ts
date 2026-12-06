/**
 * Formats a date string (YYYY-MM-DD or ISO) to a human-readable format.
 * Example: 2026-04-20 -> Apr 20, 2026
 */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '—'
  try {
    const d = new Date(date)
    if (isNaN(d.getTime())) return date
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d)
  } catch {
    return date
  }
}

/**
 * Formats an ISO timestamp to a human-readable date and time.
 * Example: 2026-04-20T15:24:02Z -> Apr 20, 2026, 3:24 PM
 */
export function formatDateTime(timestamp: string | null | undefined): string {
  if (!timestamp) return '—'
  try {
    const d = new Date(timestamp)
    if (isNaN(d.getTime())) return timestamp
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true,
    }).format(d)
  } catch {
    return timestamp
  }
}

import { useAuthStore } from '@/store/authStore'
import { DEFAULT_CURRENCY } from './currencies'

/**
 * Returns the active company's base currency code.
 */
export function getActiveCurrency(): string {
  return useAuthStore.getState().activeCompanyCurrency || DEFAULT_CURRENCY
}

/**
 * Formats a number as currency using the specified currency or active company's base currency.
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  currencyCode?: string | null,
  options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }
): string {
  const val = typeof amount === 'string' ? parseFloat(amount) : amount
  if (val === null || val === undefined || isNaN(val)) return '—'
  const currency = (currencyCode || getActiveCurrency()).toUpperCase()
  const minDigits = options?.minimumFractionDigits ?? 0
  const maxDigits = options?.maximumFractionDigits ?? 2
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: minDigits,
      maximumFractionDigits: maxDigits,
    }).format(val)
  } catch {
    return `${currency} ${val.toLocaleString('en-US', { minimumFractionDigits: minDigits, maximumFractionDigits: maxDigits })}`
  }
}

/**
 * Formats a numeric value with fixed decimal places (for reports & ledgers).
 */
export function formatNumber(amount: number | string | null | undefined, decimals = 2): string {
  const val = typeof amount === 'string' ? parseFloat(amount) : amount
  if (val === null || val === undefined || isNaN(val)) return '0.00'
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/**
 * Formats a quantity as an integer.
 * Example: 6.0010 -> "6", "100.00" -> "100"
 */
export function formatQuantity(qty: number | string | null | undefined): string {
  if (qty === null || qty === undefined || qty === '') return '0'
  const val = typeof qty === 'string' ? parseFloat(qty) : qty
  if (isNaN(val)) return '0'
  return Math.round(val).toLocaleString()
}
