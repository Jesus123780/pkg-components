import React, { type ReactNode } from 'react'
import type { ResolvedTrendSeries } from './model'
import { TREND_DASH_ARRAY } from './palette'
import styles from './TrendChart.module.css'

interface TrendLegendProps {
  series: readonly ResolvedTrendSeries[]
  /** Unit of the drawn scale: a visible series with another unit is only listed in the detail. */
  unit: string | null
  onToggle: (id: string) => void
  aside?: ReactNode
}

/** Interactive legend: each item turns its series on or off. */
export const TrendLegend: React.FC<TrendLegendProps> = ({ series, unit, onToggle, aside }) => (
  <div className={styles.legendRow}>
    <ul aria-label='Series de la gráfica' className={styles.legend}>
      {series.map((item) => {
        const offScale = item.isVisible && unit !== null && item.unit !== unit
        return (
          <li key={item.id}>
            <button
              aria-pressed={item.isVisible}
              className={styles.legendItem}
              data-off-scale={offScale || undefined}
              onClick={() => onToggle(item.id)}
              title={offScale
                ? `${item.label}: otra unidad de medida; se consulta en el detalle del punto`
                : item.description ?? item.label}
              type='button'
            >
              <svg aria-hidden='true' className={styles.legendSwatch} height='10' viewBox='0 0 22 10' width='22'>
                <line
                  stroke={item.color}
                  strokeDasharray={TREND_DASH_ARRAY[item.dash]}
                  strokeLinecap='round'
                  strokeWidth={item.isPrimary ? 3 : 2}
                  x1='2'
                  x2='20'
                  y1='5'
                  y2='5'
                />
              </svg>
              <span className={styles.legendLabel}>{item.label}</span>
            </button>
          </li>
        )
      })}
    </ul>
    {aside}
  </div>
)
