import React, { useRef, useState } from 'react'
import { Text } from '../../../atoms'
import { computeTrendChange, formatTrendChange } from './format'
import { scaleTrendX } from './geometry'
import { type TrendInspection, useTrendInspectionState } from './inspection'
import type { ResolvedTrendSeries } from './model'
import styles from './TrendChart.module.css'
import type { TrendPlotBox, TrendPointStatus, TrendTooltipRow } from './types'
import { useIsomorphicLayoutEffect } from './useElementWidth'

const TOOLTIP_GAP = 14
const TOOLTIP_EDGE = 4

interface TrendTooltipProps {
  inspection: TrendInspection
  labels: readonly string[]
  tooltipLabels?: readonly string[]
  /** Every active series, including those of another unit (they are read here, not drawn). */
  series: readonly ResolvedTrendSeries[]
  statuses?: readonly TrendPointStatus[]
  getRows?: (index: number) => TrendTooltipRow[]
  actionOf: (index: number | null) => string | null
  box: TrendPlotBox
  width: number
}

/**
 * Detail of the inspected point. It reads the original figures, never the moving drawing.
 *
 * @param props - See {@link TrendTooltipProps}.
 * @returns The tooltip, or nothing without an inspected point.
 */
export const TrendTooltip: React.FC<TrendTooltipProps> = ({
  inspection, labels, tooltipLabels, series, statuses, getRows, actionOf, box, width
}) => {
  const { index, pinned, range } = useTrendInspectionState(inspection)
  const ref = useRef<HTMLDivElement | null>(null)
  const [measured, setMeasured] = useState(0)

  useIsomorphicLayoutEffect(() => {
    const next = ref.current?.offsetWidth ?? 0
    if (next > 0 && next !== measured) setMeasured(next)
  })

  const count = labels.length
  const titleOf = (at: number): string => tooltipLabels?.[at] ?? labels[at]

  const place = (x: number): React.CSSProperties => {
    const fitsRight = x + TOOLTIP_GAP + measured <= width - TOOLTIP_EDGE
    const preferred = fitsRight ? x + TOOLTIP_GAP : x - TOOLTIP_GAP - measured
    return {
      left: Math.min(Math.max(preferred, TOOLTIP_EDGE), Math.max(TOOLTIP_EDGE, width - measured - TOOLTIP_EDGE)),
      visibility: measured > 0 ? 'visible' : 'hidden'
    }
  }

  if (range !== null) {
    const from = Math.min(range.from, range.to)
    const to = Math.max(range.from, range.to)
    return (
      <div className={styles.tooltip} ref={ref} role='presentation' style={place(scaleTrendX(to, count, box))}>
        <Text as='span' className={styles.tooltipDate} size='sm' weight={700}>{`${labels[from]} – ${labels[to]}`}</Text>
        <span className={styles.tooltipHint}>{from === to ? 'Arrastra para elegir un tramo' : 'Suelta para acercar este tramo'}</span>
      </div>
    )
  }
  if (index === null || index >= count) return null

  const status = statuses?.[index]
  const extraRows = getRows != null ? getRows(index) : []
  const action = actionOf(index)

  return (
    <div className={styles.tooltip} data-pinned={pinned || undefined} ref={ref} role='presentation' style={place(scaleTrendX(index, count, box))}>
      <div className={styles.tooltipHeader}>
        <Text as='span' className={styles.tooltipDate} size='sm' weight={700}>{titleOf(index)}</Text>
        {status != null && status !== 'closed' && (
          <span className={styles.tooltipTag}>{status === 'open' ? 'En curso' : 'Sin iniciar'}</span>
        )}
      </div>
      <ul className={styles.tooltipRows}>
        {series.map((item) => {
          const datum = item.data[index]
          const isLoss = item.negativeIsBad && datum.value !== null && datum.value < 0
          const missingText = status === 'future' || !item.marksGaps ? '—' : item.missingLabel
          const previousDatum = item.previous?.[index]
          const change = previousDatum != null ? computeTrendChange(datum.value, previousDatum.value) : null
          const components = item.getComponents != null ? item.getComponents(index) : []
          const tone = change === null || change.direction === 'flat' || !item.negativeIsBad
            ? 'neutral'
            : change.direction === 'up' ? 'good' : 'bad'
          return (
            <React.Fragment key={item.id}>
              <li className={styles.tooltipRow} data-primary={item.isPrimary || undefined}>
                <span aria-hidden='true' className={styles.tooltipSwatch} style={{ backgroundColor: item.color }} />
                <span className={styles.tooltipLabel}>{item.label}</span>
                <span className={styles.tooltipValue} data-loss={isLoss || undefined}>
                  {datum.value === null ? missingText : item.formatValue(datum.value, index)}
                  {isLoss && <span className={styles.lossTag}> pérdida</span>}
                </span>
              </li>
              {previousDatum != null && (
                <li className={styles.tooltipDetail}>
                  <span>Periodo anterior</span>
                  <span className={styles.tooltipValue}>
                    {previousDatum.value === null ? 'Sin datos' : item.formatValue(previousDatum.value, index)}
                  </span>
                </li>
              )}
              {change != null && (
                <li className={styles.tooltipDetail}>
                  <span>Variación</span>
                  <span className={styles.tooltipValue} data-tone={tone}>
                    {formatTrendChange(change, item.unit, (value) => item.formatValue(value, index))}
                  </span>
                </li>
              )}
              {components.map((component) => (
                <li className={styles.tooltipDetail} key={component.id}>
                  <span>{component.label}</span>
                  <span className={styles.tooltipValue}>{component.value}</span>
                </li>
              ))}
            </React.Fragment>
          )
        })}
      </ul>
      {extraRows.length > 0 && (
        <ul className={`${styles.tooltipRows} ${styles.tooltipExtra}`}>
          {extraRows.map((row) => (
            <li className={styles.tooltipRow} key={row.id}>
              <span aria-hidden='true' className={styles.tooltipSwatch} style={{ backgroundColor: row.color ?? 'transparent' }} />
              <span className={styles.tooltipLabel}>{row.label}</span>
              <span className={styles.tooltipValue}>{row.value}</span>
            </li>
          ))}
        </ul>
      )}
      {pinned && <span className={styles.tooltipHint}>Punto fijado · Esc o clic para soltar</span>}
      {action !== null && (
        <p className={styles.tooltipAction}>
          <span aria-hidden='true'>↗</span>
          {action}
        </p>
      )}
    </div>
  )
}

/** Reads the inspected point aloud. */
export const TrendAnnouncer: React.FC<Pick<TrendTooltipProps, 'inspection' | 'labels' | 'tooltipLabels' | 'series' | 'actionOf'>> = ({
  inspection, labels, tooltipLabels, series, actionOf
}) => {
  const { index, pinned, announce } = useTrendInspectionState(inspection)
  let text = ''
  if ((announce || pinned) && index !== null && index < labels.length) {
    const parts = series.map((item) => {
      const datum = item.data[index]
      if (datum.value === null) return `${item.label}: ${item.marksGaps ? item.missingLabel : 'sin dato'}`
      const loss = item.negativeIsBad && datum.value < 0 ? ' (pérdida)' : ''
      return `${item.label}: ${item.formatValue(datum.value, index)}${loss}`
    })
    const action = actionOf(index)
    text = [tooltipLabels?.[index] ?? labels[index], ...parts, ...(action !== '' ? [`Enter: ${action}`] : [])].join('. ')
  }
  return <span aria-live='polite' className={styles.srOnly}>{text}</span>
}
