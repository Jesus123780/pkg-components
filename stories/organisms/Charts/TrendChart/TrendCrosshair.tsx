import React from 'react'
import { scaleTrendX } from './geometry'
import { type TrendInspection, useTrendInspectionState } from './inspection'
import type { ResolvedTrendSeries } from './model'
import styles from './TrendChart.module.css'
import type { TrendPlotBox, TrendSeriesGeometry } from './types'

interface TrendCrosshairProps {
  inspection: TrendInspection
  count: number
  box: TrendPlotBox
  plotted: readonly ResolvedTrendSeries[]
  geometries: Record<string, TrendSeriesGeometry>
  markerRadius: number
}

/** Vertical reference and one mark per drawn series on the inspected point, or the dragged stretch. */
export const TrendCrosshair: React.FC<TrendCrosshairProps> = ({ inspection, count, box, plotted, geometries, markerRadius }) => {
  const { index, pinned, range } = useTrendInspectionState(inspection)

  if (range !== null) {
    const from = scaleTrendX(Math.min(range.from, range.to), count, box)
    const to = scaleTrendX(Math.max(range.from, range.to), count, box)
    return <rect className={styles.selection} height={box.bottom - box.top} width={Math.max(to - from, 1)} x={from} y={box.top} />
  }
  if (index === null || index >= count) return null

  const x = scaleTrendX(index, count, box)
  return (
    <g className={styles.activeIndicator} data-pinned={pinned || undefined} pointerEvents='none'>
      <line className={styles.activeLine} x1={x} x2={x} y1={box.top} y2={box.bottom} />
      <g className={styles.activeMarks}>
        {plotted.map((item) => {
          const point = geometries[item.id].points[index]
          if (point == null) return null
          return (
            <g key={item.id}>
              {item.isPrimary && <circle className={styles.activeHalo} cx={point.x} cy={point.y} fill={item.color} r={markerRadius + 5} />}
              <circle className={styles.activeDot} cx={point.x} cy={point.y} r={markerRadius} stroke={item.color} />
            </g>
          )
        })}
      </g>
    </g>
  )
}
