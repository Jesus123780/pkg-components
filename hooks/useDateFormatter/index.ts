import { createContext, useContext, type Context } from 'react'

/**
 * Date formatting for components.
 *
 * The formatters themselves live in `npm-pkg-hook` (utils/dateFormat) and are
 * provided by its `StoreDateFormatProvider` using the store regional settings.
 * Both packages share the same React context through a registered symbol, so
 * this package needs no dependency on npm-pkg-hook. Without a provider
 * (Storybook, tests) a minimal es-CO / America-Bogota fallback is used.
 */
type DateInput = string | number | Date | null | undefined
interface FormatOptions { fallback?: string }

export interface DateFormatter {
  settings: { dateFormat: string, timezone: string, locale: string, hour12?: boolean }
  formatDate: (input: DateInput, options?: FormatOptions) => string
  formatTime: (input: DateInput, options?: FormatOptions & { seconds?: boolean }) => string
  formatDateTime: (input: DateInput, options?: FormatOptions & { seconds?: boolean }) => string
  formatLongDate: (input: DateInput, options?: FormatOptions & { time?: boolean, weekday?: boolean }) => string
  formatDateIntl: (input: DateInput, options: Intl.DateTimeFormatOptions, extra?: FormatOptions) => string
  formatRelative: (input: DateInput, options?: FormatOptions & { now?: number }) => string
  toLocalYMD: (input: DateInput) => string
}

const toDate = (input: DateInput): Date | null => {
  if (input === null || input === undefined || input === '') return null
  let value: string | number | Date = input
  if (typeof input === 'string') {
    const text = input.trim()
    if (/^-?\d+$/.test(text)) value = Number(text)
    else if (/^\d{4}-\d{2}-\d{2}$/.test(text)) value = `${text}T12:00:00Z`
    else {
      // "2026-11-16 00:19:09.292 -0500" (backend) -> ISO, Safari rejects the former
      const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)\s*(Z|[+-]\d{2}:?\d{2})?$/.exec(text)
      if (m !== null) value = `${m[1]}T${m[2]}${m[3] === undefined || m[3] === 'Z' || m[3].includes(':') ? (m[3] ?? '') : `${m[3].slice(0, 3)}:${m[3].slice(3)}`}`
    }
  }
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const createFallbackFormatter = (): DateFormatter => {
  const settings = { dateFormat: 'DD/MM/YYYY', timezone: 'America/Bogota', locale: 'es-CO' }
  const intl = (input: DateInput, options: Intl.DateTimeFormatOptions, { fallback = '' }: FormatOptions = {}): string => {
    const date = toDate(input)
    return date !== null ? new Intl.DateTimeFormat(settings.locale, { timeZone: settings.timezone, ...options }).format(date) : fallback
  }
  const ymd = (input: DateInput): string => {
    const date = toDate(input)
    return date !== null ? new Intl.DateTimeFormat('en-CA', { timeZone: settings.timezone }).format(date) : ''
  }
  const formatDate = (input: DateInput, { fallback = '' }: FormatOptions = {}): string => {
    const [y, m, d] = ymd(input).split('-')
    return y !== '' ? `${d}/${m}/${y}` : fallback
  }
  const formatTime = (input: DateInput, { fallback = '', seconds = false }: FormatOptions & { seconds?: boolean } = {}): string =>
    intl(input, { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) }, { fallback })
  return {
    settings,
    formatDate,
    formatTime,
    formatDateTime: (input, options = {}) => toDate(input) !== null ? `${formatDate(input)} ${formatTime(input, options)}` : (options.fallback ?? ''),
    formatLongDate: (input, { fallback = '', time = false, weekday = false } = {}) =>
      intl(input, { year: 'numeric', month: 'long', day: 'numeric', ...(weekday ? { weekday: 'long' } : {}), ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) }, { fallback }),
    formatDateIntl: intl,
    formatRelative: (input, { fallback = '', now = Date.now() } = {}) => {
      const date = toDate(input)
      if (date === null) return fallback
      const minutes = Math.round((date.getTime() - now) / 60000)
      const rtf = new Intl.RelativeTimeFormat(settings.locale, { numeric: 'auto' })
      if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute')
      if (Math.abs(minutes) < 1440) return rtf.format(Math.round(minutes / 60), 'hour')
      return rtf.format(Math.round(minutes / 1440), 'day')
    },
    toLocalYMD: ymd
  }
}

const CONTEXT_KEY = Symbol.for('app.dateFormat.context')
type GlobalWithContext = typeof globalThis & { [CONTEXT_KEY]?: Context<DateFormatter> }

const getContext = (): Context<DateFormatter> => {
  const g = globalThis as GlobalWithContext
  const existing = g[CONTEXT_KEY]
  if (existing !== undefined) return existing
  const context = createContext<DateFormatter>(createFallbackFormatter())
  g[CONTEXT_KEY] = context
  return context
}

const DateFormatterContext = getContext()

/** Formatters bound to the store regional settings (date pattern + timezone). */
export const useDateFormatter = (): DateFormatter => useContext(DateFormatterContext)

const CURRENT_KEY = Symbol.for('app.dateFormat.current')
let fallbackFormatter: DateFormatter | null = null

/**
 * Same formatters for plain functions (helpers that cannot call hooks). The provider in
 * npm-pkg-hook publishes the current one under a registered symbol; without a provider
 * (Storybook, tests) the es-CO / America-Bogota fallback is used.
 * @returns The formatter bound to the current store settings.
 */
export const getDateFormatter = (): DateFormatter => {
  const current = (globalThis as typeof globalThis & { [CURRENT_KEY]?: DateFormatter })[CURRENT_KEY]
  if (current !== undefined) return current
  fallbackFormatter ??= createFallbackFormatter()
  return fallbackFormatter
}
