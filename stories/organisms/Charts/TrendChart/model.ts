import { formatTrendAxisValue, trendFormatterForUnit } from './format'
import {
  buildTrendSeriesGeometry,
  buildTrendTicks,
  computeTrendDomain,
  normalizeTrendValues,
  pickTrendLabelIndexes,
  positionTrendTicks,
  scaleTrendX,
  scaleTrendY
} from './geometry'
import type { TrendDrawing } from './motion'
import { TREND_PALETTE } from './palette'
import type {
  TrendDash,
  TrendDatum,
  TrendDomain,
  TrendInterpolation,
  TrendMarkers,
  TrendPlotBox,
  TrendPointStatus,
  TrendReferenceLine,
  TrendSeries,
  TrendSeriesGeometry,
  TrendSeriesKind,
  TrendTick,
  TrendTooltipRow
} from './types'

const PADDING_TOP = 14
const PADDING_RIGHT = 14
export const AXIS_X_HEIGHT = 26
const CHAR_WIDTH = 6.4

/** A series with every default resolved. */
export interface ResolvedTrendSeries {
  id: string
  isVisible: boolean
  label: string
  color: string
  unit: string
  data: TrendDatum[]
  previous: TrendDatum[] | null
  kind: TrendSeriesKind | null
  negativeIsBad: boolean
  missingLabel: string
  /** The series asked to say "no data" (hollow marks on the baseline and in the tooltip). */
  marksGaps: boolean
  getComponents?: (index: number) => TrendTooltipRow[]
  isPrimary: boolean
  strokeWidth: number
  dash: TrendDash
  areaOpacity: number
  markers: TrendMarkers
  interpolation: TrendInterpolation
  formatValue: (value: number, index: number) => string
  description?: string
}

export const MAX_BAR_WIDTH = 36
/** Part of the space between two dates that the bars of a date take. */
export const BAR_SHARE = 0.7

export interface TrendScale {
  /** Where points fall: with bars, narrower than the grid by `inset` on each side. */
  box: TrendPlotBox
  /** Room for half a bar beyond the first and the last date. */
  inset: number
  domain: TrendDomain
  ticks: TrendTick[]
  tickLabels: string[]
  zeroY: number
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

export const resolveTrendSeries = (
  series: readonly TrendSeries[],
  hidden: readonly string[],
  primarySeriesId: string | undefined,
  count: number,
  statuses?: readonly TrendPointStatus[]
): ResolvedTrendSeries[] => {
  const visible = series.filter((item) => item.visible !== false && !hidden.includes(item.id))
  const primaryId = (visible.find((item) => item.id === primarySeriesId) ?? visible[0])?.id

  return series.map((item, index): ResolvedTrendSeries => {
    const isPrimary = item.id === primaryId
    const kind = item.kind ?? null
    // `kind` only decides the default: an explicit `area` always wins.
    // A `line` keeps the standard look (gradient under the primary only).
    const area = item.area ?? (kind === 'area' ? true : kind === 'bar' ? false : isPrimary)
    return {
      id: item.id,
      isVisible: visible.includes(item),
      label: item.label,
      color: item.color ?? TREND_PALETTE[index % TREND_PALETTE.length],
      unit: (item.unit ?? '').trim().toLowerCase(),
      data: normalizeTrendValues(item.values, count, statuses),
      previous: item.previousValues != null ? normalizeTrendValues(item.previousValues, count) : null,
      kind,
      negativeIsBad: item.negativeIsBad === true,
      missingLabel: item.missingLabel ?? '—',
      marksGaps: item.missingLabel !== undefined,
      getComponents: item.getComponents,
      isPrimary,
      strokeWidth: item.strokeWidth ?? (isPrimary ? 2.75 : 1.75),
      dash: item.dash ?? 'solid',
      areaOpacity: area === false ? 0 : (typeof area === 'object' ? area.opacity : undefined) ?? (kind === 'area' ? 0.22 : isPrimary ? 0.26 : 0.1),
      markers: item.markers ?? (isPrimary ? 'end' : 'none'),
      interpolation: item.interpolation ?? 'monotone',
      formatValue: item.formatValue ?? trendFormatterForUnit(item.unit),
      description: item.description
    }
  })
}

/** Reference lines that belong to the drawn scale. */
export const plottedReferences = (
  references: readonly TrendReferenceLine[] | undefined,
  unit: string | undefined
): TrendReferenceLine[] => (references ?? []).filter((line) => (
  Number.isFinite(line.value) && (line.unit ?? '').trim().toLowerCase() === (unit ?? '')
))

export const buildTrendScale = (options: {
  plotted: readonly ResolvedTrendSeries[]
  references: readonly TrendReferenceLine[]
  width: number
  height: number
  integer: boolean
  unit: string | undefined
  formatAxisValue?: (value: number) => string
  axisWidth?: number
  /** Leaves room for the outer bars. Defaults to whether the chart has any. */
  barInset?: boolean
}): TrendScale => {
  const { plotted, references, width, height, integer, unit } = options
  const format = options.formatAxisValue ?? ((value: number) => formatTrendAxisValue(value, unit))
  const ticks = buildTrendTicks(
    computeTrendDomain([
      ...plotted.map((item) => item.data),
      references.map((line): TrendDatum => ({ value: line.value, state: 'value' }))
    ]),
    width < 340 || height < 140 ? 3 : 4,
    integer
  )
  const tickLabels = ticks.values.map((value) => format(value))
  const longest = tickLabels.reduce((max, label) => Math.max(max, label.length), 1)
  const axisWidth = Math.min(options.axisWidth ?? Math.max(longest * CHAR_WIDTH + 12, 30), Math.max(40, width * 0.24))
  const left = axisWidth + 6
  const right = Math.max(axisWidth + 30, width - PADDING_RIGHT)
  const count = plotted.reduce((max, item) => Math.max(max, item.data.length), 0)
  const inset = count > 1 && (options.barInset ?? plotted.some((item) => item.kind === 'bar'))
    ? Math.min(MAX_BAR_WIDTH / 2, (BAR_SHARE / 2) * (right - left) / (count - 1 + BAR_SHARE))
    : 0
  const box: TrendPlotBox = {
    left: left + inset,
    right: right - inset,
    top: PADDING_TOP,
    bottom: height
  }
  return {
    box,
    inset,
    domain: ticks.domain,
    ticks: positionTrendTicks(ticks.values, ticks.domain, box),
    tickLabels,
    zeroY: scaleTrendY(0, ticks.domain, box)
  }
}

export const buildTrendGeometries = (
  plotted: readonly ResolvedTrendSeries[],
  scale: TrendScale
): Record<string, TrendSeriesGeometry> => {
  const map: Record<string, TrendSeriesGeometry> = {}
  plotted.forEach((item) => {
    map[item.id] = buildTrendSeriesGeometry(item.data, scale.domain, scale.box, item.interpolation)
  })
  return map
}

/** Labels that fit under the plot without touching each other. */
export const visibleTrendLabels = (labels: readonly string[], box: TrendPlotBox): number[] => {
  const longest = labels.reduce((max, label) => Math.max(max, String(label).length), 1)
  const capacity = (box.right - box.left) / (longest * CHAR_WIDTH + 18)
  return pickTrendLabelIndexes(labels.length, Math.max(2, capacity))
}

/** The same drawing, described for the transition engine. */
export const toTrendDrawing = (
  keys: readonly string[],
  unit: string,
  plotted: readonly ResolvedTrendSeries[],
  scale: TrendScale
): TrendDrawing => {
  const { box, domain, zeroY } = scale
  const span = domain.max - domain.min
  return {
    keys,
    unit,
    x: {
      origin: scaleTrendX(0, keys.length, box),
      step: keys.length > 1 ? (box.right - box.left) / (keys.length - 1) : 0
    },
    y: { origin: zeroY, step: span > 0 ? -(box.bottom - box.top) / span : 0 },
    series: plotted.map((item) => ({
      id: item.id,
      curve: item.interpolation,
      values: item.data.map((datum) => datum.value)
    }))
  }
}
