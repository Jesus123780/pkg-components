import { numberFormat } from '../../../../utils'
import { formatNumber, getCurrencySymbol, getNumberLocale } from '../../../../utils/numberLocale'

/** Unit families a series can belong to (compared case-insensitively). */
export type TrendUnitKind = 'money' | 'count' | 'percent' | ''

/**
 * Unit family of a series, so `MONEY`, `money` and `Money` are the same scale.
 *
 * @param unit - Unit as declared by the series.
 * @returns The family, or `''` for a unit this chart does not know.
 */
export const normalizeTrendUnit = (unit: string | undefined): TrendUnitKind => {
  const key = (unit ?? '').trim().toLowerCase()
  return key === 'money' || key === 'count' || key === 'percent' ? key : ''
}

/**
 * Number formatter for a unit, using the app-wide number format (locale and
 * currency set once for the whole app): money with its currency symbol, counts
 * as plain numbers and percentages with a `%` sign.
 *
 * @param unit - Unit of the series.
 * @returns Formatter of an original (unrounded) value.
 */
export const trendFormatterForUnit = (unit: string | undefined): ((value: number) => string) => {
  switch (normalizeTrendUnit(unit)) {
    case 'money':
      return (value) => String(numberFormat(value) ?? '')
    case 'percent':
      return (value) => `${formatNumber(value, { maximumFractionDigits: 2 })} %`
    case 'count':
      return (value) => formatNumber(value, { maximumFractionDigits: 2 })
    default:
      return (value) => formatNumber(value)
  }
}

const COMPACT_ES: ReadonlyArray<{ from: number, suffix: string }> = [
  { from: 1e6, suffix: 'M' },
  { from: 1e3, suffix: 'mil' }
]

/**
 * Short axis text: `$ 25 mil`, `$ 1,5 M`, `12,5 %`, `1,2 mil`. In Spanish thousands read «mil»
 * (the platform abbreviates them as «k», which is not used here).
 *
 * @param value - Tick value.
 * @param unit - Unit of the axis.
 * @returns Compact text; the exact figure is always in the tooltip.
 */
export const formatTrendAxisValue = (value: number, unit?: string): string => {
  const kind = normalizeTrendUnit(unit)
  if (kind === 'percent') return `${formatNumber(value, { maximumFractionDigits: 2 })} %`

  const spanish = getNumberLocale().startsWith('es')
  const size = Math.abs(value)
  const scale = spanish ? COMPACT_ES.find((candidate) => size >= candidate.from) : undefined
  const text = spanish
    ? `${formatNumber(scale ? size / scale.from : size, { maximumFractionDigits: 2 })}${scale ? ` ${scale.suffix}` : ''}`
    : formatNumber(size, { notation: 'compact', maximumFractionDigits: 1 })
  const sign = value < 0 ? '-' : ''
  if (kind !== 'money') return `${sign}${text}`
  return `${sign}${getCurrencySymbol()}${spanish ? ' ' : ''}${text}`
}

export interface TrendChange {
  /** current − previous. */
  abs: number
  /** Relative change in percent; null without a non-zero base. */
  pct: number | null
  direction: 'up' | 'down' | 'flat'
}

/**
 * Variation between two figures of the same series. Unknown figures yield no
 * variation (never a change against zero).
 *
 * @param current - Figure of the interval.
 * @param previous - Figure of the previous period.
 * @returns The variation, or null when either figure is unknown.
 */
export const computeTrendChange = (current: number | null, previous: number | null): TrendChange | null => {
  if (current === null || previous === null) return null
  const abs = Math.round((current - previous) * 100) / 100
  const pct = previous === 0 ? null : Math.round(((current - previous) / Math.abs(previous)) * 10000) / 100
  return { abs, pct, direction: abs > 0 ? 'up' : abs < 0 ? 'down' : 'flat' }
}

/**
 * Text of a variation: `+$ 50,00 (+25 %)`; percentages are in points (`pp`).
 *
 * @param change - Variation.
 * @param unit - Unit of the series.
 * @param format - Formatter of the series values.
 * @returns Display text.
 */
export const formatTrendChange = (
  change: TrendChange,
  unit: string | undefined,
  format: (value: number) => string
): string => {
  const sign = change.abs > 0 ? '+' : ''
  const absText = normalizeTrendUnit(unit) === 'percent'
    ? `${formatNumber(change.abs, { maximumFractionDigits: 2 })} pp`
    : format(change.abs)
  const pctText = change.pct === null
    ? ''
    : ` (${change.pct > 0 ? '+' : ''}${formatNumber(change.pct, { maximumFractionDigits: 2 })} %)`
  return `${sign}${absText}${pctText}`
}
