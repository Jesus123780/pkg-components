'use client'

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { Text } from '../../../atoms'
import { formatNumber } from '../../../../utils/numberLocale'
import {
  buildTrendSeriesGeometry,
  buildTrendTicks,
  computeTrendDomain,
  nearestTrendIndex,
  normalizeTrendValues,
  pickTrendLabelIndexes,
  positionTrendTicks,
  scaleTrendX,
  scaleTrendY
} from './geometry'
import styles from './TrendChart.module.css'
import type {
  TrendChartProps,
  TrendDash,
  TrendDatum,
  TrendInterpolation,
  TrendMarkers,
  TrendPlotBox,
  TrendSeries,
  TrendSeriesGeometry
} from './types'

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

const PALETTE: readonly string[] = [
  TREND_COLORS.green,
  TREND_COLORS.blue,
  TREND_COLORS.red,
  TREND_COLORS.violet,
  TREND_COLORS.amber,
  TREND_COLORS.sky,
  TREND_COLORS.pink
]

const DASH_ARRAY: Record<TrendDash, string | undefined> = {
  solid: undefined,
  dashed: '6 5',
  dotted: '1.5 5'
}

/** Layout effect on the client, plain effect during server rendering. */
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

const FALLBACK_WIDTH = 720
const PADDING_TOP = 14
const PADDING_RIGHT = 14
const AXIS_X_HEIGHT = 26
const CHAR_WIDTH = 6.4
const TOOLTIP_GAP = 14
const TOOLTIP_EDGE = 4

interface ResolvedSeries {
  id: string
  isVisible: boolean
  label: string
  color: string
  unit: string
  data: TrendDatum[]
  isPrimary: boolean
  strokeWidth: number
  dash: TrendDash
  areaOpacity: number
  markers: TrendMarkers
  interpolation: TrendInterpolation
  formatValue: (value: number, index: number) => string
  description?: string
  group?: string
}

/**
 * Compact number for axis ticks (1,2 k · 3,4 M) in the active locale.
 *
 * @param value - Tick value.
 * @returns Compact text.
 */
const formatCompact = (value: number): string => {
  try {
    return formatNumber(value, { notation: 'compact', maximumFractionDigits: 1 })
  } catch {
    return String(value)
  }
}

/**
 * Plain localized number, used when a series has no formatter of its own.
 *
 * @param value - Original value.
 * @returns Localized text.
 */
const formatPlain = (value: number): string => {
  try {
    return formatNumber(value)
  } catch {
    return String(value)
  }
}

/**
 * Plot height for a container width, so narrow containers get a shorter
 * chart instead of a squeezed one.
 *
 * @param width - Container width in px.
 * @returns Plot height in px.
 */
export const resolveTrendHeight = (width: number): number => {
  if (width < 340) return 176
  if (width < 520) return 204
  if (width < 900) return 244
  return 272
}

/**
 * Tracks the width of an element. The SVG is drawn 1:1 in pixels, so circles
 * stay circles and text is never stretched.
 *
 * The element arrives through a callback ref kept in state: the plot is not
 * mounted while the chart shows an empty state, and it must be measured as
 * soon as it appears.
 *
 * @returns The callback ref and the current width in px (a fallback before the first measure).
 */
export const useElementWidth = (): [(element: HTMLElement | null) => void, number] => {
  const [element, setElement] = useState<HTMLElement | null>(null)
  const [width, setWidth] = useState(FALLBACK_WIDTH)

  useIsomorphicLayoutEffect(() => {
    if (!element) return undefined
    const measure = (): void => {
      const next = Math.round(element.getBoundingClientRect().width)
      if (next > 0) setWidth((previous) => (previous === next ? previous : next))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return [setElement, width]
}

/**
 * Multi-series SVG trend chart.
 *
 * Keeps the visual identity of the sales trend (gradient under the main line,
 * left-to-right reveal, end marker with halo) and adds several series on one
 * shared time scale, an interactive legend, a neutral multi-value tooltip and
 * mouse / touch / keyboard inspection. Curves are shape preserving: they pass
 * through the real points and never overshoot them.
 *
 * It is purely presentational: it does not fetch, aggregate or round figures.
 *
 * @param props - See {@link TrendChartProps}.
 * @returns The chart.
 */
export const TrendChart: React.FC<TrendChartProps> = ({
  labels,
  series,
  primarySeriesId,
  hiddenSeriesIds,
  defaultHiddenSeriesIds,
  onHiddenSeriesChange,
  tooltipLabels,
  pointStatuses,
  getTooltipRows,
  formatAxisValue = formatCompact,
  integerAxis,
  showLegend,
  height,
  ariaLabel,
  refreshing = false,
  emptyTitle = 'No hay datos para mostrar',
  emptyDescription = 'No hay información disponible para el periodo seleccionado.',
  className,
  legendAside
}) => {
  const uid = useId().replace(/:/g, '')
  const tooltipRef = useRef<HTMLDivElement | null>(null)
  const [plotRef, width] = useElementWidth()

  const [internalHidden, setInternalHidden] = useState<readonly string[]>(defaultHiddenSeriesIds ?? [])
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [tooltipWidth, setTooltipWidth] = useState(0)

  const hidden = hiddenSeriesIds ?? internalHidden
  const count = labels.length

  const resolved = useMemo((): ResolvedSeries[] => {
    const visible = series.filter((item) => item.visible !== false && !hidden.includes(item.id))
    const primaryId = (visible.find((item) => item.id === primarySeriesId) ?? visible[0])?.id

    return series.map((item: TrendSeries, index): ResolvedSeries => {
      const isPrimary = item.id === primaryId
      const area = item.area ?? isPrimary
      return {
        id: item.id,
        isVisible: visible.includes(item),
        label: item.label,
        color: item.color ?? PALETTE[index % PALETTE.length],
        unit: item.unit ?? '',
        data: normalizeTrendValues(item.values, count, pointStatuses),
        isPrimary,
        strokeWidth: item.strokeWidth ?? (isPrimary ? 2.75 : 1.75),
        dash: item.dash ?? 'solid',
        areaOpacity: area === false ? 0 : (typeof area === 'object' ? area.opacity : undefined) ?? (isPrimary ? 0.26 : 0.1),
        markers: item.markers ?? (isPrimary ? 'end' : 'none'),
        interpolation: item.interpolation ?? 'monotone',
        formatValue: item.formatValue ?? formatPlain,
        description: item.description,
        group: item.group
      }
    })
  }, [series, hidden, primarySeriesId, count, pointStatuses])

  const visible = useMemo(() => resolved.filter((item) => item.isVisible), [resolved])
  const primary = visible.find((item) => item.isPrimary) ?? null
  // One vertical scale per chart: only series sharing the primary unit are plotted.
  const plotted = useMemo(
    () => (primary ? visible.filter((item) => item.unit === primary.unit) : []),
    [visible, primary]
  )

  const plotHeight = height ?? resolveTrendHeight(width)
  const svgHeight = plotHeight + AXIS_X_HEIGHT

  const scale = useMemo(() => {
    const ticks = buildTrendTicks(
      computeTrendDomain(plotted.map((item) => item.data)),
      width < 340 ? 3 : 4,
      integerAxis ?? primary?.unit === 'count'
    )
    const tickLabels = ticks.values.map((value) => formatAxisValue(value))
    const longest = tickLabels.reduce((max, label) => Math.max(max, label.length), 1)
    const axisWidth = Math.min(Math.max(longest * CHAR_WIDTH + 12, 30), Math.max(40, width * 0.24))
    const box: TrendPlotBox = {
      left: axisWidth + 6,
      right: Math.max(axisWidth + 30, width - PADDING_RIGHT),
      top: PADDING_TOP,
      bottom: plotHeight
    }
    return {
      box,
      domain: ticks.domain,
      ticks: positionTrendTicks(ticks.values, ticks.domain, box),
      tickLabels,
      zeroY: scaleTrendY(0, ticks.domain, box)
    }
  }, [plotted, width, plotHeight, formatAxisValue, integerAxis, primary?.unit])

  const geometries = useMemo(() => {
    const map: Record<string, TrendSeriesGeometry> = {}
    plotted.forEach((item) => {
      map[item.id] = buildTrendSeriesGeometry(item.data, scale.domain, scale.box, item.interpolation)
    })
    return map
  }, [plotted, scale])

  const xLabelIndexes = useMemo(() => {
    const longest = labels.reduce((max, label) => Math.max(max, String(label).length), 1)
    const capacity = (scale.box.right - scale.box.left) / (longest * CHAR_WIDTH + 18)
    return pickTrendLabelIndexes(count, Math.max(2, capacity))
  }, [labels, count, scale.box])

  const hasFigures = plotted.some((item) => item.data.some((datum) => datum.value !== null))
  const lastFigureIndex = useMemo(() => {
    let last = -1
    plotted.forEach((item) => {
      item.data.forEach((datum, index) => { if (datum.value !== null && index > last) last = index })
    })
    return last
  }, [plotted])

  const firstPendingIndex = pointStatuses ? pointStatuses.findIndex((status) => status !== 'closed') : -1

  const toggleSeries = useCallback((id: string): void => {
    const next = hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id]
    if (hiddenSeriesIds === undefined) setInternalHidden(next)
    onHiddenSeriesChange?.(next)
  }, [hidden, hiddenSeriesIds, onHiddenSeriesChange])

  const moveTo = useCallback((index: number): void => {
    if (count === 0) return
    setActiveIndex(Math.min(count - 1, Math.max(0, index)))
  }, [count])

  const handlePointer = (event: React.PointerEvent<SVGRectElement>): void => {
    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect()
    if (!bounds) return
    const index = nearestTrendIndex(event.clientX - bounds.left, count, scale.box)
    if (index >= 0) setActiveIndex(index)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const current = activeIndex ?? Math.max(lastFigureIndex, 0)
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        moveTo(activeIndex === null ? current : current + 1)
        break
      case 'ArrowLeft':
        event.preventDefault()
        moveTo(activeIndex === null ? current : current - 1)
        break
      case 'Home':
        event.preventDefault()
        moveTo(0)
        break
      case 'End':
        event.preventDefault()
        moveTo(count - 1)
        break
      case 'Escape':
        setActiveIndex(null)
        break
      default:
        break
    }
  }

  // Data can shrink while a point is active (e.g. a shorter period).
  useEffect(() => {
    if (activeIndex !== null && activeIndex >= count) setActiveIndex(null)
  }, [activeIndex, count])

  useIsomorphicLayoutEffect(() => {
    const measured = tooltipRef.current?.offsetWidth ?? 0
    if (measured > 0 && measured !== tooltipWidth) setTooltipWidth(measured)
  })

  const legendVisible = showLegend ?? series.length > 1
  const rootClass = [styles.root, className].filter(Boolean).join(' ')

  const legend = legendVisible && (
    <div className={styles.legendRow}>
      <ul aria-label='Series de la gráfica' className={styles.legend}>
        {resolved.map((item) => {
          const isOn = visible.some((candidate) => candidate.id === item.id)
          const offScale = isOn && primary !== null && item.unit !== primary.unit
          return (
            <li key={item.id}>
              <button
                aria-pressed={isOn}
                className={styles.legendItem}
                data-off-scale={offScale || undefined}
                onClick={() => toggleSeries(item.id)}
                title={offScale
                  ? `${item.label}: otra unidad de medida; se consulta en el detalle del punto`
                  : item.description ?? item.label}
                type='button'
              >
                <svg aria-hidden='true' className={styles.legendSwatch} height='10' viewBox='0 0 22 10' width='22'>
                  <line
                    stroke={item.color}
                    strokeDasharray={DASH_ARRAY[item.dash]}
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
      {legendAside}
    </div>
  )

  if (count === 0) {
    return (
      <div className={rootClass}>
        <div className={styles.state} role='status'>
          <Text as='p' className={styles.stateTitle} size='md' weight={600}>{emptyTitle}</Text>
          <Text as='p' className={styles.stateText} size='sm'>{emptyDescription}</Text>
        </div>
      </div>
    )
  }

  if (visible.length === 0) {
    return (
      <div className={rootClass}>
        {legend}
        <div className={styles.state} role='status'>
          <Text as='p' className={styles.stateTitle} size='md' weight={600}>
            Todas las series están ocultas
          </Text>
          <Text as='p' className={styles.stateText} size='sm'>
            Activa al menos un indicador para ver la gráfica.
          </Text>
        </div>
      </div>
    )
  }

  const { box, ticks, tickLabels, zeroY } = scale
  const active = activeIndex !== null && activeIndex < count ? activeIndex : null
  const activeX = active !== null ? scaleTrendX(active, count, box) : 0
  const activeStatus = active !== null ? pointStatuses?.[active] : undefined
  const extraRows = active !== null && getTooltipRows ? getTooltipRows(active) : []
  const markerRadius = width < 420 ? 3.5 : 4.5

  let tooltipLeft = 0
  if (active !== null) {
    const fitsRight = activeX + TOOLTIP_GAP + tooltipWidth <= width - TOOLTIP_EDGE
    const preferred = fitsRight ? activeX + TOOLTIP_GAP : activeX - TOOLTIP_GAP - tooltipWidth
    tooltipLeft = Math.min(Math.max(preferred, TOOLTIP_EDGE), Math.max(TOOLTIP_EDGE, width - tooltipWidth - TOOLTIP_EDGE))
  }

  const describe = (index: number): string => {
    const header = tooltipLabels?.[index] ?? labels[index]
    const parts = visible.map((item) => {
      const datum = item.data[index]
      return `${item.label}: ${datum.value === null ? 'sin dato' : item.formatValue(datum.value, index)}`
    })
    return [header, ...parts].join('. ')
  }

  const pendingX = firstPendingIndex >= 0
    ? Math.max(box.left, scaleTrendX(firstPendingIndex, count, box) - (count > 1 ? (box.right - box.left) / (count - 1) / 2 : 0))
    : null

  return (
    <div className={rootClass} data-refreshing={refreshing || undefined}>
      {legend}

      <div
        aria-label={`${ariaLabel ?? `Gráfica de ${primary?.label ?? 'tendencia'}`}. Usa las flechas para recorrer los puntos.`}
        className={styles.plot}
        onBlur={() => setActiveIndex(null)}
        onKeyDown={handleKeyDown}
        ref={plotRef}
        role='group'
        tabIndex={0}
      >
        <svg
          aria-hidden='true'
          className={styles.svg}
          height={svgHeight}
          viewBox={`0 0 ${width} ${svgHeight}`}
          width={width}
        >
          <defs>
            <clipPath id={`trendReveal-${uid}`}>
              <rect className={styles.revealMask} height={svgHeight} width={width} x={0} y={0} />
            </clipPath>
            <clipPath id={`trendAbove-${uid}`}>
              <rect height={Math.max(zeroY - box.top + 8, 0)} width={width} x={0} y={box.top - 8} />
            </clipPath>
            <clipPath id={`trendBelow-${uid}`}>
              <rect height={Math.max(box.bottom - zeroY + 8, 0)} width={width} x={0} y={zeroY} />
            </clipPath>
            {plotted.filter((item) => item.areaOpacity > 0).map((item) => (
              <React.Fragment key={item.id}>
                <linearGradient
                  gradientUnits='userSpaceOnUse'
                  id={`trendFillUp-${uid}-${item.id}`}
                  x1='0'
                  x2='0'
                  y1={box.top}
                  y2={zeroY}
                >
                  <stop offset='0%' stopColor={item.color} stopOpacity={item.areaOpacity} />
                  <stop offset='60%' stopColor={item.color} stopOpacity={item.areaOpacity * 0.36} />
                  <stop offset='100%' stopColor={item.color} stopOpacity='0' />
                </linearGradient>
                <linearGradient
                  gradientUnits='userSpaceOnUse'
                  id={`trendFillDown-${uid}-${item.id}`}
                  x1='0'
                  x2='0'
                  y1={zeroY}
                  y2={box.bottom}
                >
                  <stop offset='0%' stopColor={item.color} stopOpacity='0' />
                  <stop offset='100%' stopColor={item.color} stopOpacity={item.areaOpacity} />
                </linearGradient>
              </React.Fragment>
            ))}
          </defs>

          {/* Horizontal grid, Y labels and the zero line */}
          <g className={styles.grid}>
            {ticks.map((tick, index) => (
              <g key={tick.value}>
                <line
                  className={tick.value === 0 ? styles.zeroLine : styles.gridline}
                  x1={box.left}
                  x2={box.right}
                  y1={tick.y}
                  y2={tick.y}
                />
                <text className={styles.axisLabel} textAnchor='end' x={box.left - 8} y={tick.y + 4}>
                  {tickLabels[index]}
                </text>
              </g>
            ))}
          </g>

          {/* Open / future intervals: figures still moving or not yet confirmed */}
          {pendingX !== null && pendingX < box.right && (
            <rect
              className={styles.pendingBand}
              height={box.bottom - box.top}
              width={box.right - pendingX}
              x={pendingX}
              y={box.top}
            />
          )}

          <g clipPath={`url(#trendReveal-${uid})`}>
            {plotted.filter((item) => item.areaOpacity > 0).map((item) => (
              <g className={styles.area} key={`area-${item.id}`}>
                <path
                  clipPath={`url(#trendAbove-${uid})`}
                  d={geometries[item.id].area}
                  fill={`url(#trendFillUp-${uid}-${item.id})`}
                />
                <path
                  clipPath={`url(#trendBelow-${uid})`}
                  d={geometries[item.id].area}
                  fill={`url(#trendFillDown-${uid}-${item.id})`}
                />
              </g>
            ))}

            {/* Secondary lines first so the primary stays on top */}
            {[...plotted].sort((a, b) => Number(a.isPrimary) - Number(b.isPrimary)).map((item) => {
              const geometry = geometries[item.id]
              const last = geometry.lastIndex >= 0 ? geometry.points[geometry.lastIndex] : null
              const isolated = geometry.points.filter(Boolean).length === 1
              return (
                <g className={styles.series} data-primary={item.isPrimary || undefined} key={item.id}>
                  <path
                    className={styles.line}
                    d={geometry.line}
                    data-series-id={item.id}
                    fill='none'
                    stroke={item.color}
                    strokeDasharray={DASH_ARRAY[item.dash]}
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={item.strokeWidth}
                  />
                  {item.markers === 'all' && geometry.points.map((point, index) => point && (
                    <circle
                      className={styles.marker}
                      cx={point.x}
                      cy={point.y}
                      key={index}
                      r={markerRadius - 1.5}
                      stroke={item.color}
                    />
                  ))}
                  {(item.markers === 'end' || isolated) && last && (
                    <g className={styles.endPoint}>
                      <circle className={styles.endPointHalo} cx={last.x} cy={last.y} fill={item.color} r={markerRadius + 4.5} />
                      <circle className={styles.endPointCore} cx={last.x} cy={last.y} r={markerRadius} stroke={item.color} />
                    </g>
                  )}
                </g>
              )
            })}
          </g>

          {/* X labels */}
          <g className={styles.axisX}>
            {xLabelIndexes.map((index) => {
              const x = scaleTrendX(index, count, box)
              const anchor = index === 0 && count > 1 ? 'start' : index === count - 1 && count > 1 ? 'end' : 'middle'
              return (
                <text className={styles.axisLabel} key={index} textAnchor={anchor} x={x} y={box.bottom + 18}>
                  {labels[index]}
                </text>
              )
            })}
          </g>

          {/* Reference line and one marker per visible series */}
          {active !== null && (
            <g className={styles.activeIndicator} pointerEvents='none'>
              <line className={styles.activeLine} x1={activeX} x2={activeX} y1={box.top} y2={box.bottom} />
              {plotted.map((item) => {
                const point = geometries[item.id].points[active]
                if (!point) return null
                return (
                  <g key={item.id}>
                    {item.isPrimary && (
                      <circle className={styles.activeHalo} cx={point.x} cy={point.y} fill={item.color} r={markerRadius + 5} />
                    )}
                    <circle className={styles.activeDot} cx={point.x} cy={point.y} r={markerRadius} stroke={item.color} />
                  </g>
                )
              })}
            </g>
          )}

          <rect
            className={styles.hitArea}
            height={box.bottom - box.top + AXIS_X_HEIGHT}
            onPointerDown={handlePointer}
            onPointerLeave={(event) => { if (event.pointerType === 'mouse') setActiveIndex(null) }}
            onPointerMove={handlePointer}
            width={Math.max(box.right - box.left + 16, 0)}
            x={box.left - 8}
            y={box.top}
          />
        </svg>

        {!hasFigures && (
          <div className={styles.overlayState} role='status'>
            <Text as='p' className={styles.stateTitle} size='md' weight={600}>Datos no disponibles</Text>
            <Text as='p' className={styles.stateText} size='sm'>
              Aún no hay cifras confirmadas para los indicadores seleccionados.
            </Text>
          </div>
        )}

        {active !== null && (
          <div
            className={styles.tooltip}
            ref={tooltipRef}
            role='presentation'
            style={{ left: tooltipLeft, visibility: tooltipWidth > 0 ? 'visible' : 'hidden' }}
          >
            <div className={styles.tooltipHeader}>
              <Text as='span' className={styles.tooltipDate} size='sm' weight={700}>
                {tooltipLabels?.[active] ?? labels[active]}
              </Text>
              {activeStatus && activeStatus !== 'closed' && (
                <span className={styles.tooltipTag}>
                  {activeStatus === 'open' ? 'En curso' : 'Sin iniciar'}
                </span>
              )}
            </div>
            <ul className={styles.tooltipRows}>
              {visible.map((item) => {
                const datum = item.data[active]
                return (
                  <li className={styles.tooltipRow} data-primary={item.isPrimary || undefined} key={item.id}>
                    <span aria-hidden='true' className={styles.tooltipSwatch} style={{ backgroundColor: item.color }} />
                    <span className={styles.tooltipLabel}>{item.label}</span>
                    <span className={styles.tooltipValue}>
                      {datum.value === null ? '—' : item.formatValue(datum.value, active)}
                    </span>
                  </li>
                )
              })}
            </ul>
            {extraRows.length > 0 && (
              <ul className={`${styles.tooltipRows} ${styles.tooltipExtra}`}>
                {extraRows.map((row) => (
                  <li className={styles.tooltipRow} key={row.id}>
                    <span
                      aria-hidden='true'
                      className={styles.tooltipSwatch}
                      style={{ backgroundColor: row.color ?? 'transparent' }}
                    />
                    <span className={styles.tooltipLabel}>{row.label}</span>
                    <span className={styles.tooltipValue}>{row.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <span aria-live='polite' className={styles.srOnly}>
          {active !== null ? describe(active) : ''}
        </span>
      </div>
    </div>
  )
}
