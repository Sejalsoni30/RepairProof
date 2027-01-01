import type { Language } from '../types/repair'

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `rp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function generateRecordCode(existingCodes: string[]): string {
  const year = new Date().getFullYear()
  const prefix = `RP-${year}-`
  let maxNum = 0
  for (const code of existingCodes) {
    if (code.startsWith(prefix)) {
      const parsed = Number.parseInt(code.slice(prefix.length), 10)
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed
      }
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`
}

export function formatDateTime(iso: string | undefined, lang: Language): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d)
  } catch {
    return d.toLocaleString()
  }
}

export function formatDateTimeAscii(iso: string | undefined): string {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d)
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ')
  }
}

export function formatINR(value: string | number | undefined): string {
  if (value === undefined || value === null || value === '') return '—'
  const num = typeof value === 'number' ? value : Number.parseFloat(value)
  if (Number.isNaN(num)) return String(value)
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num)
  } catch {
    return `INR ${num}`
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function maskImei(imei: string): string {
  const digits = imei.replace(/\s+/g, '')
  if (digits.length <= 4) return digits
  return `${'•'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`
}
