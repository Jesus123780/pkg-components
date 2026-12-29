import React, { memo } from 'react'
import { scaleTrendX, scaleTrendY } from './geometry'
import { BAR_SHARE, MAX_BAR_WIDTH, type ResolvedTrendSeries, type TrendScale } from './model'
import { TREND_COLORS, TREND_DASH_ARRAY } from './palette'
import styles from './TrendChart.module.css'
import type { TrendPointStatus, TrendReferenceLine, TrendSeriesGeometry } from './types'

const MIN_BAR_WIDTH = 3

interface TrendPlotProps {
  uid: string
  width: number
  svgHeight: number
  scale: TrendScale
  labels: readonly string[]
  labelIndexes: readonly number[]
  plotted: readonly ResolvedTrendSeries[]
  geometries: Record<string, TrendSeriesGeometry>
  references: readonly TrendReferenceLine[]
  statuses?: readonly TrendPointStatus[]
  highlightedSeriesId?: string | null
}

/**
 * The drawing itself: axes, areas, lines, bars and marks. Memoized and free of pointer state, so
 * inspecting points never renders it. `data-motion-*` marks what `useTrendMotion` moves.
 */
export const TrendPlot: React.FC<TrendPlotProps> = memo(({
  uid, width, svgHeight, scale, labels, labelIndexes, plotted, geometries, references, statuses, highlightedSeriesId
}) => {
  const { box, inset, ticks, tickLabels, zeroY } = scale
  // The grid reaches the edges; the points of a chart with bars do not.
  const gridLeft = box.left - inset
  const gridRight = box.right + inset
  const count = labels.length
  const hasNegative = scale.domain.min < 0
  const markerRadius = width < 420 ? 3.5 : 4.5
  const lossColor = TREND_COLORS.red
  const bars = plotted.filter((item) => item.kind === 'bar')
  const slot = count > 1 ? (box.right - box.left) / (count - 1) : box.right - box.left
  const barWidth = Math.min(MAX_BAR_WIDTH, Math.max(MIN_BAR_WIDTH, (slot * BAR_SHARE) / Math.max(bars.length, 1)))
  const highlight = highlightedSeriesId != null && plotted.some((item) => item.id === highlightedSeriesId) ? highlightedSeriesId : null
  const dimmed = (id: string): true | undefined => (highlight !== null && id !== highlight) || undefined

  const firstPending = statuses != null ? statuses.findIndex((status) => status !== 'closed') : -1
  const pendingX = firstPending >= 0
    ? Math.max(gridLeft, scaleTrendX(firstPending, count, box) - (count > 1 ? slot / 2 : 0))
    : null

  return (
    <>
      <defs>
        <clipPath id={`trendReveal-${uid}`}>
          <rect className={styles.revealMask} height={svgHeight} width={Math.max(width - gridLeft + 8, 0)} x={gridLeft - 8} y={0} />
        </clipPath>
        <clipPath id={`trendAbove-${uid}`}>
          <rect data-motion-above='' height={Math.max(zeroY - box.top + 8, 0)} width={width} x={0} y={box.top - 8} />
        </clipPath>
        <clipPath id={`trendBelow-${uid}`}>
          <rect data-motion-below='' height={Math.max(box.bottom - zeroY + 8, 0)} width={width} x={0} y={zeroY} />
        </clipPath>
        {plotted.filter((item) => item.areaOpacity > 0).map((item) => (
          <React.Fragment key={item.id}>
            <linearGradient gradientUnits='userSpaceOnUse' id={`trendFillUp-${uid}-${item.id}`} x1='0' x2='0' y1={box.top} y2={zeroY}>
              <stop offset='0%' stopColor={item.color} stopOpacity={item.areaOpacity} />
              <stop offset='60%' stopColor={item.color} stopOpacity={item.areaOpacity * 0.36} />
              <stop offset='100%' stopColor={item.color} stopOpacity='0' />
            </linearGradient>
            <linearGradient gradientUnits='userSpaceOnUse' id={`trendFillDown-${uid}-${item.id}`} x1='0' x2='0' y1={box.bottom} y2={zeroY}>
              <stop offset='0%' stopColor={item.negativeIsBad ? lossColor : item.color} stopOpacity={item.areaOpacity * 0.7} />
              <stop offset='100%' stopColor={item.negativeIsBad ? lossColor : item.color} stopOpacity='0' />
            </linearGradient>
          </React.Fragment>
        ))}
      </defs>

      {/* Horizontal grid, Y labels and the zero line */}
      <g className={styles.grid}>
        <g data-motion-ghost-axes='' />
        {ticks.map((tick, index) => (
          <g data-motion-tick={tick.value} key={tick.value} transform={`translate(0 ${tick.y})`}>
            <line
              className={tick.value === 0 ? styles.zeroLine : styles.gridline}
              data-emphasis={tick.value === 0 && hasNegative ? 'true' : undefined}
              x1={gridLeft}
              x2={gridRight}
              y1={0}
              y2={0}
            />
            <text className={styles.axisLabel} textAnchor='end' x={gridLeft - 8} y={4}>{tickLabels[index]}</text>
          </g>
        ))}
      </g>

      {/* Interval in progress (or not started yet) */}
      {pendingX !== null && pendingX < gridRight && (
        <rect className={styles.pendingBand} height={box.bottom - box.top} width={gridRight - pendingX} x={pendingX} y={box.top} />
      )}

      <g clipPath={`url(#trendReveal-${uid})`}>
        <g data-motion-ghosts='' />

        {/* Secondary series first so the primary stays on top; every series carries its own area */}
        {[...plotted].sort((a, b) => {
          const kindOrder = Number(b.kind === 'bar') - Number(a.kind === 'bar')
          return kindOrder !== 0 ? kindOrder : Number(a.isPrimary) - Number(b.isPrimary)
        }).map((item) => {
          const geometry = geometries[item.id]
          if (item.kind === 'bar') {
            const offset = (bars.indexOf(item) - (bars.length - 1) / 2) * barWidth
            return (
              <g className={styles.series} data-bar-series={item.id} data-dimmed={dimmed(item.id)} data-motion-series={item.id} key={item.id}>
                {geometry.points.map((point, index) => {
                  const datum = item.data[index]
                  if (point == null || datum.value === null) return null
                  const x = point.x + offset - barWidth / 2
                  const isLoss = item.negativeIsBad && datum.value < 0
                  return (
                    <rect
                      className={styles.bar}
                      data-loss={isLoss || undefined}
                      data-motion-bar={index}
                      // Bars hang from the zero line; the offset keeps grouped and edge bars in place while moving.
                      data-motion-bar-offset={x + barWidth / 2 - point.x}
                      fill={isLoss ? lossColor : item.color}
                      height={datum.value === 0 ? 0 : Math.max(Math.abs(point.y - zeroY), 1)}
                      key={index}
                      rx={1.5}
                      width={barWidth}
                      x={x}
                      y={Math.min(point.y, zeroY)}
                    />
                  )
                })}
              </g>
            )
          }

          const last = geometry.lastIndex >= 0 ? geometry.points[geometry.lastIndex] : null
          const isolated = geometry.points.filter(Boolean).length === 1
          // A figure between two gaps has no line to belong to: without a mark it would not be seen.
          const alone = geometry.points.filter((point, index) => (
            point != null && geometry.points[index - 1] == null && geometry.points[index + 1] == null && index !== geometry.lastIndex
          ))
          return (
            <g
              className={styles.series}
              data-dimmed={dimmed(item.id)}
              data-motion-series={item.id}
              data-primary={item.isPrimary || undefined}
              key={item.id}
            >
              {item.areaOpacity > 0 && (
                <g className={styles.area}>
                  <path clipPath={`url(#trendAbove-${uid})`} d={geometry.area} data-motion-area='' fill={`url(#trendFillUp-${uid}-${item.id})`} />
                  <path clipPath={`url(#trendBelow-${uid})`} d={geometry.area} data-motion-area='' fill={`url(#trendFillDown-${uid}-${item.id})`} />
                </g>
              )}
              <path
                className={styles.line}
                clipPath={item.negativeIsBad ? `url(#trendAbove-${uid})` : undefined}
                d={geometry.line}
                data-series-id={item.id}
                fill='none'
                stroke={item.color}
                strokeDasharray={TREND_DASH_ARRAY[item.dash]}
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={item.strokeWidth}
              />
              {item.negativeIsBad && hasNegative && (
                <path
                  className={styles.line}
                  clipPath={`url(#trendBelow-${uid})`}
                  d={geometry.line}
                  data-loss-for={item.id}
                  fill='none'
                  stroke={lossColor}
                  strokeDasharray={TREND_DASH_ARRAY[item.dash]}
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={item.strokeWidth}
                />
              )}
              {item.markers === 'all' && (
                <g data-motion-fade=''>
                  {geometry.points.map((point, index) => point != null && (
                    <circle className={styles.marker} cx={point.x} cy={point.y} key={index} r={markerRadius - 1.5} stroke={item.color} />
                  ))}
                </g>
              )}
              {item.markers !== 'all' && alone.length > 0 && (
                <g data-motion-fade=''>
                  {alone.map((point) => point != null && (
                    <circle className={styles.marker} cx={point.x} cy={point.y} key={point.x} r={markerRadius - 1.5} stroke={item.color} />
                  ))}
                </g>
              )}
              {(item.markers === 'end' || isolated) && last != null && (
                <g className={styles.endPoint}>
                  <circle className={styles.endPointHalo} cx={last.x} cy={last.y} data-motion-end='' fill={item.color} r={markerRadius + 4.5} />
                  <circle className={styles.endPointCore} cx={last.x} cy={last.y} data-motion-end='' r={markerRadius} stroke={item.color} />
                </g>
              )}
            </g>
          )
        })}

        {/* Intervals without a figure: the line breaks there and a hollow mark says so */}
        <g data-motion-fade=''>
          {plotted.map((item) => item.data.map((datum, index) => {
            if (datum.value !== null || statuses?.[index] === 'future' || !item.marksGaps) return null
            return (
              <circle
                className={styles.gapMarker}
                cx={scaleTrendX(index, count, box)}
                cy={zeroY}
                data-gap-for={item.id}
                key={`gap-${item.id}-${index}`}
                r={3}
                stroke={item.color}
              />
            )
          }))}
        </g>
      </g>

      {references.map((line) => (
        <g className={styles.reference} data-motion-reference={line.value} key={line.id} transform={`translate(0 ${scaleTrendY(line.value, scale.domain, box)})`}>
          <line x1={gridLeft} x2={gridRight} y1={0} y2={0} />
          <text textAnchor='start' x={gridLeft + 6} y={-5}>{line.label}</text>
        </g>
      ))}

      {/* X labels */}
      <g className={styles.axisX}>
        {labelIndexes.map((index) => (
          <text
            className={styles.axisLabel}
            data-motion-label={index}
            key={index}
            // The outer labels lean inwards unless the outer bars already leave them room.
            textAnchor={count === 1 || inset >= 12 ? 'middle' : index === 0 ? 'start' : index === count - 1 ? 'end' : 'middle'}
            x={scaleTrendX(index, count, box)}
            y={box.bottom + 18}
          >
            {labels[index]}
          </text>
        ))}
      </g>
    </>
  )
})

TrendPlot.displayName = 'TrendPlot'
