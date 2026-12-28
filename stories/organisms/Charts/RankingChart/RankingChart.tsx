'use client'

import React from 'react'
import { Icon, Text } from '../../../atoms'
import { formatNumber } from '../../../../utils/numberLocale'
import { normalizeTrendValue } from '../TrendChart/geometry'
import { TREND_COLORS } from '../TrendChart/TrendChart'
import styles from './RankingChart.module.css'

export interface RankingChartItem {
  /** Stable identifier. Defaults to the label. */
  id?: string
  label: string
  /** Magnitude that sizes the bar. `null` = no figure (no bar). */
  value: number | string | null | undefined
  /** Already formatted figure shown next to the label (e.g. "16 unidades"). */
  detail?: string
  /** Supporting figure of another measure, already formatted (e.g. the count next to an amount). It never sizes the bar. */
  secondary?: string
  /** Name of an `Icon` that identifies the category (e.g. a payment method). */
  icon?: string
}

export interface RankingChartProps {
  items: readonly RankingChartItem[]
  /** Bar color: one hue for the whole ranking (it encodes one measure). */
  color?: string
  /** Formats the value when an item has no `detail`. */
  formatValue?: (value: number, index: number) => string
  /** Adds each item's share of the total (only for non-negative values). */
  showShare?: boolean
  /** Shows the position (1, 2, 3…) before each label. The order is always the one received. */
  numbered?: boolean
  /** Accessible name of the list. */
  ariaLabel?: string
  emptyMessage?: string
  className?: string
}

/**
 * Share of a part in a total, in the active number locale.
 *
 * @param part - Value of the item.
 * @param total - Sum of every item.
 * @returns e.g. "87,9 %".
 */
const formatShare = (part: number, total: number): string => {
  const share = Math.round((part / total) * 1000) / 10
  try {
    return `${formatNumber(share)} %`
  } catch {
    return `${share} %`
  }
}

/**
 * Horizontal ranking: one row per category with its figure and a bar sized
 * against the largest one. It is the companion of `TrendChart` for data that
 * is a ranking of categories rather than a series in time (top products,
 * payment methods, reasons…): long labels stay readable and every figure is
 * shown as text, so the bars only reinforce the comparison.
 *
 * Purely presentational: items are drawn in the order received.
 *
 * @param props - See {@link RankingChartProps}.
 * @returns The ranking list.
 */
export const RankingChart: React.FC<RankingChartProps> = ({
  items,
  color = TREND_COLORS.blue,
  formatValue,
  showShare = false,
  numbered = false,
  ariaLabel,
  emptyMessage = 'No hay datos para mostrar.',
  className
}) => {
  const rootClass = [styles.root, className].filter(Boolean).join(' ')

  if (items.length === 0) {
    return (
      <div className={rootClass}>
        <Text as='p' className={styles.empty} size='sm'>{emptyMessage}</Text>
      </div>
    )
  }

  const values = items.map((item) => normalizeTrendValue(item.value).value)
  // Bars compare magnitudes: the scale is the largest absolute value.
  const max = values.reduce<number>((largest, value) => Math.max(largest, Math.abs(value ?? 0)), 0)
  const allNonNegative = values.every((value) => value === null || value >= 0)
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  const withShare = showShare && allNonNegative && total > 0

  return (
    <ol aria-label={ariaLabel} className={rootClass} style={{ ['--ranking-color' as string]: color }}>
      {items.map((item, index) => {
        const value = values[index]
        const detail = item.detail ?? (value === null ? '—' : formatValue ? formatValue(value, index) : String(value))
        const width = value === null || max === 0 ? 0 : (Math.abs(value) / max) * 100
        return (
          <li className={styles.row} key={item.id ?? `${item.label}-${index}`}>
            {(item.icon !== undefined || numbered) && (
              <span aria-hidden='true' className={styles.lead} data-kind={item.icon !== undefined ? 'icon' : 'position'}>
                {item.icon !== undefined ? <Icon color='currentColor' icon={item.icon} size={16} /> : index + 1}
              </span>
            )}
            <div className={styles.content}>
              <div className={styles.head}>
                <span className={styles.label}>{item.label}</span>
                <span className={styles.figure}>
                  {withShare && value !== null && (
                    <span className={styles.share}>{formatShare(value, total)}</span>
                  )}
                  {item.secondary !== undefined && <span className={styles.secondary}>{item.secondary}</span>}
                  <strong className={styles.detail}>{detail}</strong>
                </span>
              </div>
              <div aria-hidden='true' className={styles.track}>
                <span
                  className={styles.fill}
                  data-negative={value !== null && value < 0 ? true : undefined}
                  style={{ width: `${width}%`, ['--ranking-delay' as string]: `${Math.min(index, 12) * 40}ms` }}
                />
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
