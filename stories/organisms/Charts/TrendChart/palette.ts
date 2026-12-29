import type { TrendDash } from './types'

/**
 * Series colors, as CSS custom properties declared on the chart root (see
 * TrendChart.module.css). The order was validated for adjacent contrast under
 * color-vision deficiency; identity is reinforced by the stroke pattern.
 */
export const TREND_COLORS = {
  green: 'var(--trend-green, #3d9a66)',
  blue: 'var(--trend-blue, #2f6fde)',
  red: 'var(--trend-red, #d9534f)',
  violet: 'var(--trend-violet, #8a56d8)',
  amber: 'var(--trend-amber, #c98510)',
  sky: 'var(--trend-sky, #1899b8)',
  pink: 'var(--trend-pink, #d65a9c)',
  slate: 'var(--trend-slate, #4a5568)',
  navy: 'var(--trend-navy, #1e3a8a)',
  muted: 'var(--trend-muted, #8a94a6)'
} as const

export const TREND_PALETTE: readonly string[] = [
  TREND_COLORS.green,
  TREND_COLORS.blue,
  TREND_COLORS.red,
  TREND_COLORS.violet,
  TREND_COLORS.amber,
  TREND_COLORS.sky,
  TREND_COLORS.pink
]

export const TREND_DASH_ARRAY: Record<TrendDash, string | undefined> = {
  solid: undefined,
  dashed: '6 5',
  dotted: '1.5 5'
}
