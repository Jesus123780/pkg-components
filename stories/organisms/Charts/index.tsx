'use client'

import React, { useEffect, useId, useMemo, useRef, useState, type FC } from 'react'
import { choices } from '../../../scripts/tokens/choices'
import hStyles from './horizontalBarChart.module.css'
import { createChart, LineStyle, CrosshairMode } from 'lightweight-charts'
import { ChartComponent } from '../ChartComponentLightWeight'
import {
  Doughnut,
  Pie
} from 'react-chartjs-2'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts'
import { Text } from '../../atoms'
import { areaConfig } from '../ChartComponentLightWeight/chartConfig'
import { formatNumber } from '../../../utils/numberLocale'
import { buildTrendTicks, computeTrendDomain, normalizeTrendValue, scaleTrendY } from './TrendChart/geometry'
import { resolveTrendHeight, TrendChart, useElementWidth } from './TrendChart/TrendChart'
import type { TrendChartProps, TrendSeries } from './TrendChart/types'
export * from './KmhGoalChart/KmhGoalChart'
export * from './TrendChart'
export * from './RankingChart'

/**
 * Chart.js-style dataset. The first block is the historical contract; the
 * optional second block configures the series in the multi-series renderer.
 */
interface ChartDataset extends Partial<Omit<TrendSeries, 'id' | 'label' | 'values' | 'color'>> {
  label: string
  data: ReadonlyArray<number | string | null | undefined>
  backgroundColor?: string | string[]
  borderColor?: string | string[]
  borderWidth?: number
  /** Stable identifier. Defaults to the dataset position. */
  id?: string
  /** Series color. Falls back to `borderColor`. */
  color?: string
}

interface ChartData {
  labels: string[]
  datasets: ChartDataset[]
}

interface ChartOptions {
  indexAxis: string
  elements: {
    bar: {
      borderWidth: number
    }
  }
  responsive: boolean
  plugins: {
    legend: {
      position: string
    }
    title: {
      display: boolean
    }
  }
  type: string
}

const dataTest: ChartData = {
  labels: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio'],
  datasets: [
    {
      label: 'ejemplo',
      data: [12, 19, 3, 5, 2, 3],
      backgroundColor: [
        'rgba(255, 99, 132, 0.2)',
        'rgba(54, 162, 235, 0.2)',
        'rgba(255, 206, 86, 0.2)',
        'rgba(75, 192, 192, 0.2)',
        'rgba(153, 102, 255, 0.2)',
        'rgba(255, 159, 64, 0.2)'
      ],
      borderColor: [
        'rgba(255, 99, 132, 1)',
        'rgba(54, 162, 235, 1)',
        'rgba(255, 206, 86, 1)',
        'rgba(75, 192, 192, 1)',
        'rgba(153, 102, 255, 1)',
        'rgba(255, 159, 64, 1)'
      ],
      borderWidth: 1
    }
  ]
}

const optionsTest: ChartOptions = {
  indexAxis: 'y',
  elements: {
    bar: {
      borderWidth: 2
    }
  },
  responsive: true,
  plugins: {
    legend: {
      position: 'right'
    },
    title: {
      display: true
    }
  },
  type: 'doughnut'
}

interface HorizontalBarChartProps {
  data?: ChartData
  options?: ChartOptions
}

/* =========================================================
   HorizontalBarChart (SVG line chart)
   =========================================================
   Thin adapter over TrendChart (./TrendChart): the single SVG line engine of
   the package. It keeps the original `{ data, options, seriesLabel, color }`
   signature so existing consumers (Chart.js style `{ labels, datasets }`)
   keep working, and every dataset is now drawn as its own series.

   The constants and helpers below are shared with BarChat.
*/

const HBC_VIEWBOX_W = 720
const HBC_PADDING = { top: 24, right: 20, bottom: 28, left: 56 }
const HBC_DEFAULT_STROKE = 'var(--color-feedback-success-dark)'

interface HbcPoint {
  key: string
  label: string
  /** Real figure (zero and negatives included), or null when there is none. */
  value: number | null
}

/**
 * Normalizes Chart.js-style `{ labels, datasets }` data into chart points,
 * using the first dataset as the plotted series.
 *
 * @param {ChartData | undefined} input - Chart data in Chart.js format.
 * @returns {HbcPoint[]} Normalized points.
 */
const hbcNormalizePoints = (input?: ChartData): HbcPoint[] => {
  const labels = Array.isArray(input?.labels) ? input?.labels : []
  const series = Array.isArray(input?.datasets?.[0]?.data)
    ? input?.datasets?.[0]?.data
    : []

  if (!series || series.length === 0) { return [] }

  return series.map((raw, index) => {
    const label = typeof labels?.[index] === 'string'
      ? (labels[index] as string)
      : `${index + 1}`

    return {
      key: `${label}-${index}`,
      label,
      value: normalizeTrendValue(raw).value
    }
  })
}

/**
 * Compact number formatter for axis labels (e.g. 1.2k, 3.4M).
 *
 * @param {number} value - Numeric value.
 * @returns {string} Compact representation.
 */
const hbcFormatCompact = (value: number): string => {
  try {
    return formatNumber(value, { notation: 'compact', maximumFractionDigits: 1 })
  } catch {
    return String(Math.round(value))
  }
}

/**
 * Plain number formatter for tooltips.
 *
 * @param {number} value - Numeric value.
 * @returns {string} Localized number.
 */
const hbcFormatNumber = (value: number): string => {
  try {
    return formatNumber(value)
  } catch {
    return String(value)
  }
}

/**
 * Resolves the horizontal tooltip position and alignment.
 *
 * @param {number} x - Active point horizontal coordinate.
 * @returns {React.CSSProperties} Tooltip positioning styles.
 */
const hbcGetTooltipPosition = (x: number, viewWidth: number = HBC_VIEWBOX_W): React.CSSProperties => {
  const percentage = (x / viewWidth) * 100
  const clamped = Math.min(Math.max(percentage, 9), 91)

  const alignment = clamped <= 12 ? 'left' : clamped >= 88 ? 'right' : 'center'
  const translate = { left: '0', center: '-50%', right: '-100%' }

  return {
    left: `${clamped}%`,
    ['--tooltip-offset' as string]: translate[alignment]
  }
}

type HorizontalBarChartExtraKey = 'primarySeriesId' | 'hiddenSeriesIds' | 'defaultHiddenSeriesIds' |
'onHiddenSeriesChange' | 'tooltipLabels' | 'pointStatuses' | 'getTooltipRows' | 'formatAxisValue' |
'showLegend' | 'height' | 'refreshing' | 'className'

type HorizontalBarChartExtras = Pick<TrendChartProps, HorizontalBarChartExtraKey>

interface SvgHorizontalBarChartProps extends HorizontalBarChartExtras {
  /** Chart.js-style data ({ labels, datasets }). Every dataset is a series. */
  data?: ChartData
  /** Reserved for API compatibility; not used by the SVG renderer. */
  options?: ChartOptions | Record<string, unknown>
  /** Accessible label for the (first) series. */
  seriesLabel?: string
  /** Stroke / area color of the first series. Falls back to the dataset borderColor or theme token. */
  color?: string
}

const hbcFirstColor = (value?: string | string[]): string | undefined =>
  Array.isArray(value) ? value[0] : value

/**
 * Maps the Chart.js-style contract to TrendChart series.
 *
 * @param data - `{ labels, datasets }` data.
 * @param seriesLabel - Label override for the first series.
 * @param color - Color override for the first series.
 * @returns Labels and series for the multi-series renderer.
 */
export const hbcToTrendSeries = (
  data: ChartData | undefined,
  seriesLabel?: string,
  color?: string
): { labels: string[], series: TrendSeries[] } => {
  const datasets = Array.isArray(data?.datasets) ? data.datasets : []
  const length = datasets.reduce(
    (max, dataset) => Math.max(max, Array.isArray(dataset?.data) ? dataset.data.length : 0),
    0
  )
  const sourceLabels = Array.isArray(data?.labels) ? data.labels : []
  const labels = Array.from({ length }, (_, index) => (
    typeof sourceLabels[index] === 'string' ? sourceLabels[index] : `${index + 1}`
  ))

  const series = datasets
    .filter((dataset) => Array.isArray(dataset?.data))
    .map((dataset, index): TrendSeries => {
      const {
        label, data: values, backgroundColor, borderColor, borderWidth, id, color: datasetColor, ...config
      } = dataset
      const first = index === 0
      void backgroundColor
      void borderWidth
      return {
        ...config,
        id: id ?? `series-${index}`,
        label: (first ? seriesLabel : undefined) ?? label ?? `Serie ${index + 1}`,
        values,
        color: (first ? color : undefined) ??
          datasetColor ??
          hbcFirstColor(borderColor) ??
          (first ? HBC_DEFAULT_STROKE : undefined)
      }
    })

  return { labels, series }
}

/**
 * Line chart with the historical `{ data, options, seriesLabel, color }`
 * contract. It delegates to {@link TrendChart}, so existing screens get the
 * shape-preserving curves, real negatives and multi-series support without
 * changes; without data it shows the empty state (never demo figures).
 */
export const HorizontalBarChart: FC<SvgHorizontalBarChartProps> = ({
  data,
  seriesLabel,
  color,
  options: _options,
  ...chartProps
}) => {
  const { labels, series } = useMemo(
    () => hbcToTrendSeries(data, seriesLabel, color),
    [data, seriesLabel, color]
  )

  return (
    <TrendChart
      {...chartProps}
      ariaLabel={`Gráfico de ${series[0]?.label ?? seriesLabel ?? 'Serie'}`}
      labels={labels}
      series={series}
    />
  )
}

export const HorizontalBarChartJs: FC<HorizontalBarChartProps> = ({ data, options }) => {
  return (
    <div className='header' style={{ width: '100%', height: '400px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          width={500}
          height={300}
          data={data as any}
          margin={{
            top: 5,
            right: 30,
            left: 20,
            bottom: 5
          }}
        >
          <CartesianGrid strokeDasharray="5 5" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line yAxisId={0} type="monotone" dataKey="pv" stroke={`${choices.color.brand.fuelYellow}`} strokeDasharray="5 5" />
          <Line type="monotone" dataKey="uv" stroke={`${choices.color.brand.kellyGreen}`} strokeDasharray="5 5" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

interface CircleProps {
  data?: ChartData
  options?: ChartOptions
}

export const Circle: FC<CircleProps> = ({ data, options }) => {
  return (
    <div className='header'>
      <div className='links'></div>
      <Pie data={data ?? dataTest} options={options ?? optionsTest} />
    </div>
  )
}

interface DoughnutCharProps {
  data?: ChartData
  options?: ChartOptions
}

export const DoughnutChar: FC<DoughnutCharProps> = ({ data, options }) => {
  return (
    <div className='header'>
      <div className='links'></div>
      <Doughnut data={data ?? dataTest} options={options ?? optionsTest} />
    </div>
  )
}

/* =========================================================
   BarChat (SVG bar chart)
   =========================================================
   Hand-drawn SVG vertical bar chart that removes the react-chartjs-2
   dependency. It shares the visual language of HorizontalBarChart /
   SalesTrendChart: gridlines with compact Y labels, a left-to-right reveal
   animation, keyboard-accessible bars, a floating tooltip and an empty state.

   Keeps the original `{ data, options }` signature (Chart.js-style
   `{ labels, datasets }`) so existing consumers keep working.
*/

const BAR_GAP_RATIO = 0.35
const BAR_MAX_WIDTH = 46
const BAR_RADIUS = 6

interface BarGeometryBar {
  x: number
  y: number
  width: number
  height: number
  /** The bar hangs below the zero line. */
  negative: boolean
  point: HbcPoint
  index: number
}

/**
 * Builds the bar-chart geometry: bars, gridlines/ticks and the plotting box.
 * Bars grow from the zero line, so a negative value hangs below it; a point
 * without a figure has no bar (it is not drawn as zero).
 *
 * @param {HbcPoint[]} points - Normalized chart points.
 * @param {number} viewWidth - SVG width in px (drawn 1:1, never stretched).
 * @param {number} viewHeight - SVG height in px.
 * @returns {object | null} Bar geometry, or null when there are no points.
 */
const barBuildGeometry = (points: HbcPoint[], viewWidth: number, viewHeight: number) => {
  if (points.length === 0) { return null }

  const innerWidth = Math.max(viewWidth - HBC_PADDING.left - HBC_PADDING.right, 1)
  const innerHeight = viewHeight - HBC_PADDING.top - HBC_PADDING.bottom
  const plotLeft = HBC_PADDING.left
  const box = {
    left: plotLeft,
    right: plotLeft + innerWidth,
    top: HBC_PADDING.top,
    bottom: HBC_PADDING.top + innerHeight
  }

  const scale = buildTrendTicks(computeTrendDomain([
    points.map((point) => ({ value: point.value, state: 'value' as const }))
  ]))
  const baselineY = scaleTrendY(0, scale.domain, box)

  const slot = innerWidth / points.length
  const barWidth = Math.min(slot * (1 - BAR_GAP_RATIO), BAR_MAX_WIDTH)

  const bars: BarGeometryBar[] = points.map((point, index) => {
    const slotCenter = plotLeft + slot * index + slot / 2
    const valueY = point.value === null ? baselineY : scaleTrendY(point.value, scale.domain, box)

    return {
      x: slotCenter - barWidth / 2,
      y: Math.min(valueY, baselineY),
      width: barWidth,
      height: Math.abs(baselineY - valueY),
      negative: valueY > baselineY,
      point,
      index
    }
  })

  const ticks = scale.values.map((value) => ({ value, y: scaleTrendY(value, scale.domain, box) }))

  return {
    bars,
    ticks,
    innerWidth,
    innerHeight,
    baselineY,
    plotTop: box.top,
    plotLeft,
    plotRight: box.right,
    slot,
    hasNegative: scale.domain.min < 0
  }
}

interface SvgBarChartProps {
  /** Chart.js-style data ({ labels, datasets }). */
  data?: ChartData
  /** Reserved for API compatibility; not used by the SVG renderer. */
  options?: ChartOptions
  /** Accessible label for the series. */
  seriesLabel?: string
  /** Bar color. Falls back to the dataset borderColor or theme token. */
  color?: string
  /** Formats the original value for the tooltip and the accessible text. */
  formatValue?: (value: number, index: number) => string
}

export const BarChat: FC<SvgBarChartProps> = ({
  data,
  seriesLabel,
  color,
  formatValue
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const generatedId = useId().replace(/:/g, '')
  const gradientId = `barFill-${generatedId}`
  const revealId = `barReveal-${generatedId}`

  // No demo fallback: without data the empty state is shown.
  const resolvedData = data
  const barColor = color ??
    hbcFirstColor(resolvedData?.datasets?.[0]?.borderColor) ??
    HBC_DEFAULT_STROKE
  const describeValue = (point: HbcPoint, index: number): string => (
    point.value === null ? '—' : (formatValue ?? hbcFormatNumber)(point.value, index)
  )
  const label = seriesLabel ?? resolvedData?.datasets?.[0]?.label ?? 'Serie'

  const points = useMemo(
    () => hbcNormalizePoints(resolvedData),
    [resolvedData]
  )

  // Drawn 1:1 in pixels: text and rounded corners are never stretched.
  const [wrapRef, viewWidth] = useElementWidth()
  const viewHeight = resolveTrendHeight(viewWidth) + 16

  const geometry = useMemo(
    () => barBuildGeometry(points, viewWidth, viewHeight),
    [points, viewWidth, viewHeight]
  )

  const animationKey = useMemo(
    () => points.map((point) => `${point.label}:${point.value}`).join('|'),
    [points]
  )

  const active = activeIndex !== null
    ? geometry?.bars[activeIndex] ?? null
    : null

  /**
   * Keyboard navigation across bars.
   *
   * @param {React.KeyboardEvent} event - Keyboard interaction.
   * @param {number} index - Current bar index.
   * @returns {void}
   */
  const handleBarKeyDown = (event: React.KeyboardEvent, index: number): void => {
    const lastIndex = points.length - 1

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        setActiveIndex(Math.min(index + 1, lastIndex))
        break
      case 'ArrowLeft':
        event.preventDefault()
        setActiveIndex(Math.max(index - 1, 0))
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(lastIndex)
        break
      case 'Escape':
        setActiveIndex(null)
        break
      default:
        break
    }
  }

  if (points.length === 0 || !geometry) {
    return (
      <div className={hStyles.empty}>
        <Text as='p' className={hStyles.emptyTitle} size='md' weight={600}>
          No hay datos para mostrar
        </Text>
        <Text as='p' className={hStyles.emptyText} size='sm'>
          No hay información disponible para el periodo seleccionado.
        </Text>
      </div>
    )
  }

  const tooltipPosition = active ? hbcGetTooltipPosition(active.x + active.width / 2, viewWidth) : null
  const revealHeight = viewHeight

  return (
    <div className={hStyles.chartWrap} ref={wrapRef}>
      <svg
        aria-label={`Gráfico de ${label}`}
        className={hStyles.svg}
        height={viewHeight}
        role='img'
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        width={viewWidth}
        style={{ ['--hbc-color' as string]: barColor }}
      >
        <defs>
          <linearGradient id={gradientId} x1='0' x2='0' y1='0' y2='1'>
            <stop offset='0%' stopColor={barColor} stopOpacity='0.95' />
            <stop offset='100%' stopColor={barColor} stopOpacity='0.55' />
          </linearGradient>

          <clipPath key={animationKey} clipPathUnits='userSpaceOnUse' id={revealId}>
            <rect
              className={hStyles.barRevealMask}
              height={revealHeight}
              width={viewWidth}
              x={0}
              y={0}
            />
          </clipPath>
        </defs>

        {/* Horizontal grid and Y-axis labels */}
        <g className={hStyles.grid}>
          {geometry.ticks.map((tick, index) => (
            <g
              className={hStyles.gridRow}
              key={`tick-${index}`}
              style={{ ['--grid-delay' as string]: `${200 + index * 65}ms` }}
            >
              <line
                className={tick.value === 0 && geometry.hasNegative ? hStyles.zeroLine : hStyles.gridline}
                x1={HBC_PADDING.left}
                x2={viewWidth - HBC_PADDING.right}
                y1={tick.y}
                y2={tick.y}
              />
              <text
                className={hStyles.axisLabel}
                textAnchor='end'
                x={HBC_PADDING.left - 8}
                y={tick.y + 4}
              >
                {hbcFormatCompact(tick.value)}
              </text>
            </g>
          ))}
        </g>

        {/* Bars revealed with a single clip path */}
        <g clipPath={`url(#${revealId})`}>
          {geometry.bars.map((bar) => (
            <rect
              className={hStyles.bar}
              fill={`url(#${gradientId})`}
              height={bar.height}
              key={bar.point.key}
              rx={Math.min(BAR_RADIUS, bar.width / 2)}
              style={{
                ['--bar-delay' as string]: `${200 + bar.index * 45}ms`,
                // A negative bar grows downwards from the zero line.
                transformOrigin: bar.negative ? 'top center' : undefined
              }}
              width={bar.width}
              x={bar.x}
              y={bar.y}
            />
          ))}
        </g>

        {/* Interactive, keyboard-accessible bar hotspots */}
        {geometry.bars.map((bar, index) => (
          <rect
            aria-label={`${bar.point.label}: ${describeValue(bar.point, index)}`}
            aria-pressed={activeIndex === index}
            className={hStyles.hotspot}
            height={geometry.innerHeight}
            key={`hotspot-${bar.point.key}`}
            onBlur={() => setActiveIndex(null)}
            onFocus={() => setActiveIndex(index)}
            onKeyDown={(event) => handleBarKeyDown(event, index)}
            onMouseEnter={() => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(null)}
            role='button'
            tabIndex={0}
            width={geometry.slot}
            x={geometry.plotLeft + geometry.slot * index}
            y={HBC_PADDING.top}
          />
        ))}

        {/* Selected bar highlight */}
        {active && (
          <rect
            className={hStyles.barActive}
            height={active.height}
            pointerEvents='none'
            rx={Math.min(BAR_RADIUS, active.width / 2)}
            width={active.width}
            x={active.x}
            y={active.y}
          />
        )}
      </svg>

      {/* X-axis labels */}
      <div
        className={hStyles.axisXBars}
        style={{ paddingLeft: HBC_PADDING.left, paddingRight: HBC_PADDING.right }}
      >
        {geometry.bars.map((bar, index) => {
          const totalBars = geometry.bars.length
          const interval = Math.ceil(totalBars / 10)
          const shouldShow = totalBars <= 10 ||
            index === 0 ||
            index === totalBars - 1 ||
            index % interval === 0

          return (
            <span
              className={hStyles.axisXLabel}
              key={bar.point.key}
              title={bar.point.label}
            >
              {shouldShow ? bar.point.label : ''}
            </span>
          )
        })}
      </div>

      {/* Floating tooltip */}
      {active && tooltipPosition && (
        <div
          aria-live='polite'
          className={hStyles.tooltip}
          key={active.point.key}
          style={tooltipPosition}
        >
          <Text as='span' className={hStyles.tooltipDate} size='sm'>
            {active.point.label}
          </Text>
          <Text as='span' className={hStyles.tooltipValue} size='md' weight={700}>
            {describeValue(active.point, active.index)}
          </Text>
        </div>
      )}
    </div>
  )
}
export const LightweightChartComponent = () => {
  const chartRef = useRef(null)

  useEffect(() => {
    // Crear el gráfico y asociarlo con el div
    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: chartRef.current.clientHeight
    })

    // Definir los datos y la serie
    const lineSeries = chart.addLineSeries()
    lineSeries.setData([
      { time: 1633072800, value: 70 },
      { time: 1633076400, value: 72 },
      { time: 1633080000, value: 75 },
      { time: 1633083600, value: 80 }
    ])

    // Limpiar el gráfico cuando el componente se desmonte
    return () => {
      chart.remove()
    }
  }, [])

  return <div ref={chartRef} style={{ width: '100%', height: '400px' }} />
}

export const LargeChartComponent = () => {
  const chartRef = useRef(null)

  useEffect(() => {
    // Crear el gráfico y asociarlo con el div
    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: chartRef.current.clientHeight,
      layout: {
        backgroundColor: '#1E1E1E', // Fondo oscuro para la sección del gráfico
        textColor: '#D1D4D7' // Color del texto
      },
      grid: {
        vertLines: {
          color: '#333' // Color de las líneas verticales
        },
        horzLines: {
          color: '#333' // Color de las líneas horizontales
        }
      },
      crosshair: {
        mode: 0 // Modo de cruce (0=por defecto)
      },
      priceScale: {
        borderColor: '#555' // Color de borde del eje Y (de precios)
      },
      timeScale: {
        borderColor: '#555' // Color de borde del eje X (de tiempo)
      }
    })

    // Crear la serie de velas
    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#4fff00', // Color para las velas alcistas
      borderUpColor: '#4fff00', // Color de borde para las velas alcistas
      wickUpColor: '#4fff00', // Color de la mecha de las velas alcistas
      downColor: '#ff4976', // Color para las velas bajistas
      borderDownColor: '#ff4976', // Color de borde para las velas bajistas
      wickDownColor: '#ff4976' // Color de la mecha de las velas bajistas
    })

    // Datos de ejemplo para las velas (formato: [tiempo, apertura, cierre, mínimo, máximo])
    const candlestickData = [
      { time: 1633072800, open: 40000, high: 41000, low: 39000, close: 40500 },
      { time: 1633076400, open: 40500, high: 42000, low: 40000, close: 41500 },
      { time: 1633080000, open: 41500, high: 42500, low: 41000, close: 42000 },
      { time: 1633083600, open: 42000, high: 44000, low: 41500, close: 43000 },
      { time: 1633087200, open: 43000, high: 45000, low: 42000, close: 44000 },
      { time: 1633090800, open: 44000, high: 46000, low: 43000, close: 45000 },
      { time: 1633094400, open: 45000, high: 47000, low: 44000, close: 46000 },
      { time: 1633098000, open: 46000, high: 48000, low: 45500, close: 47000 }
    ]

    // Establecer los datos de la serie
    candlestickSeries.setData(candlestickData)

    // Suscripción para el movimiento del cruce (crosshair)
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time) return
      const price = param.seriesData.get(candlestickSeries)
      console.log(`Price at time ${param.time}: Open: ${price.open}, Close: ${price.close}`)
    })

    // Limpiar el gráfico cuando el componente se desmonte
    return () => {
      chart.remove()
    }
  }, [])

  return (
    <div
      ref={chartRef}
      style={{ width: '100%', height: '500px', position: 'relative' }}
    />
  )
}

export const SalesDashboardChart = () => {
  useEffect(() => {
    // Datos proporcionados
    const data = [
      { day: 'Domingos', totalSales: 20000 },
      { day: 'Lunes', totalSales: 0 },
      { day: 'Martes', totalSales: 35001.8 },
      { day: 'Miércoles', totalSales: 0 },
      { day: 'Jueves', totalSales: 1000 },
      { day: 'Viernes', totalSales: 0 },
      { day: 'Sábados', totalSales: 0 }
    ]

    // Convertir los días en un arreglo de fechas o índices (timestamps para un gráfico de líneas)
    const chartData = data.map((item, index) => ({
      time: index, // Usa un índice como "time"
      value: item.totalSales
    }))

    // Crear el gráfico
    const chart = createChart('chart-container', {
      width: 600,
      height: 400,
      crosshair: {
        mode: CrosshairMode.Normal
      }
    })

    // Crear la línea de ventas
    const lineSeries = chart.addLineSeries({
      color: '#4e73df',
      lineStyle: LineStyle.Solid,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 5
    })

    // Establecer los datos en la serie
    lineSeries.setData(chartData.map((item) => ({ time: item.time, value: item.value })))
  }, [])

  return (
    <div id="chart-container" style={{ position: 'relative', width: '600px', height: '400px' }}></div>
  )
}

interface StockMovementsChartProps {
  className?: string
  width?: number
  title?: string
  height?: number
  chartData: Array<{
    date: string
    TotalIn: number
    TotalOut: number
  }>
}

export const StockMovementsChart: FC<StockMovementsChartProps> = ({
  chartData,
  className,
  width = 600,
  height = 400,
  title = ''
}) => {
  const stockOutData = chartData.map((item) => ({
    time: item.date,
    value: item.TotalOut
  }))

  const stockInData = chartData.map((item) => ({
    time: item.date,
    value: item.TotalIn
  }))

  const TotalAdjustment = chartData.map((item) => ({
    time: item.date,
    value: item.TotalAdjustment
  }))

  const dataSets = [
    { name: 'stock_in', data: stockInData, config: areaConfig },
    { name: 'stock_out', data: stockOutData, config: areaConfig },
    { name: 'total_adjustment', data: TotalAdjustment, config: { ...areaConfig, lineColor: 'rgba(187, 160, 6, 0.89)' } }
  ]

  return (
    <div className={className}>
      <Text size='5xl'>
        {title}
      </Text>
      <ChartComponent
        width={width}
        height={height}
        data={dataSets}
        currentPrice={{
          time: Date.now(),
          value: 19.10
        }}
      />
    </div>
  )
}
