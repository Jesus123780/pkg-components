import type { ReactNode } from 'react'
import type { TrendInspection } from './inspection'

/** Raw value accepted by a series. `null`/`undefined`/`''` mean "unknown", never zero. */
export type TrendRawValue = number | string | null | undefined

/**
 * What a normalized value is. They are never collapsed into one another:
 * - `value`: a real figure (zero and negatives included).
 * - `missing`: the source has no figure for the point (unknown).
 * - `invalid`: the source sent something that is not a finite number.
 */
export type TrendValueState = 'value' | 'missing' | 'invalid'

export interface TrendDatum {
  /** Finite number, or `null` when the point has no plottable figure. */
  value: number | null
  state: TrendValueState
}

/** Lifecycle of a point: `future` has no confirmed figure and is never drawn as zero. */
export type TrendPointStatus = 'closed' | 'open' | 'future'

export type TrendInterpolation = 'monotone' | 'linear' | 'step'

export type TrendDash = 'solid' | 'dashed' | 'dotted'

export type TrendMarkers = 'none' | 'end' | 'all'

export interface TrendAreaConfig {
  /** Opacity of the gradient at the line (0–1). */
  opacity?: number
}

/** One line of the chart. Only `id`, `label` and `values` are required. */
export interface TrendSeries {
  /** Stable identifier: drives visibility, colors and React keys. */
  id: string
  /** Name shown in the legend and the tooltip. */
  label: string
  /** One value per label, sharing the chart's time scale. */
  values: readonly TrendRawValue[]
  /** Any CSS color (token, hex…). Defaults to the palette slot of its position. */
  color?: string
  /** Stroke width in px. Defaults to 2.75 (primary) / 1.75 (secondary). */
  strokeWidth?: number
  /** Stroke pattern: identity never depends on color alone. */
  dash?: TrendDash
  /** `false` hides the series (it stays in the legend). Default `true`. */
  visible?: boolean
  /**
   * Unit of measure. Series are only plotted together when they share it, so
   * money, counts and percentages never share one vertical scale.
   */
  unit?: string
  /** Gradient under the line. Defaults to on for the primary series only. */
  area?: boolean | TrendAreaConfig
  /** Point markers. Default `end` for the primary series, `none` otherwise. */
  markers?: TrendMarkers
  /** Formats the ORIGINAL value for the tooltip and the accessible text. */
  formatValue?: (value: number, index: number) => string
  /** Curve between points. Default `monotone` (shape preserving, no overshoot). */
  interpolation?: TrendInterpolation
  /** Optional legend group (e.g. "Ventas", "Impuestos"). */
  group?: string
  /** Short explanation shown as the legend item title. */
  description?: string
  /**
   * How the series is drawn. `line` (or omitted) is the standard look (a gradient
   * under the primary series only). `bar` hangs from the zero line; `area` is a
   * line with a gradient of its own. All kinds of one chart share its single vertical scale.
   */
  kind?: TrendSeriesKind
  /**
   * A negative figure is a loss (not just a smaller number): the part below
   * zero is drawn in the loss color and the tooltip flags it.
   */
  negativeIsBad?: boolean
  /** Same series for the previous period, aligned by index: enables the variation in the tooltip. */
  previousValues?: readonly TrendRawValue[]
  /** Text for a point without a figure (not a future one). Default `—`. */
  missingLabel?: string
  /** Components of a derived figure for a point (e.g. margin = profit / revenue). */
  getComponents?: (index: number) => TrendTooltipRow[]
}

export type TrendSeriesKind = 'line' | 'bar' | 'area'

/** Extra line of the tooltip that is not a plotted series. */
export interface TrendTooltipRow {
  id: string
  label: string
  value: string
  /** Optional swatch color. */
  color?: string
}

/** A constant drawn across the plot. */
export interface TrendReferenceLine {
  id: string
  label: string
  value: number
  /** Unit of the value; the line is only drawn on a scale of the same unit. */
  unit?: string
}

export interface TrendChartProps {
  /**
   * Stable identity of each point (e.g. `day:2026-12-29`), aligned with `labels`. Points with the
   * same key travel to their new place when the data changes; unrelated dates are never paired.
   * Default: `labels`.
   */
  pointKeys?: readonly string[]
  /** Share one instance between charts to synchronize their crosshair (see `useTrendInspection`). */
  inspection?: TrendInspection
  /** `false`: the crosshair is drawn but the detail is shown by another synchronized chart. Default `true`. */
  showTooltip?: boolean
  /** Horizontal lines on the shared scale (average, target…). Only those of the plotted unit are drawn. */
  referenceLines?: readonly TrendReferenceLine[]
  /** Emphasizes one series and dims the others (e.g. while its indicator is hovered). */
  highlightedSeriesId?: string | null
  /** Enables selecting a stretch with a mouse drag; receives the inclusive indexes. */
  onRangeSelect?: (from: number, to: number) => void
  /** Fixed width (px) for the Y labels, so stacked charts line up. Default: the width of the longest label. */
  axisWidth?: number
  /** Room for the outer bars at both ends. Defaults to whether the chart has bars; set it on the charts that line up with one. */
  barInset?: boolean
  /** Hides the X labels (stacked charts that share the axis of the last one). Default `true`. */
  showXAxis?: boolean
  /** Content that belongs to the plot (e.g. charts that share its dates), before the data table. */
  belowPlot?: ReactNode
  /** Offers the plotted observations as a keyboard-accessible table. */
  dataTable?: boolean
  /** X-axis labels: one per point, shared by every series. */
  labels: readonly string[]
  series: readonly TrendSeries[]
  /** Series drawn as the protagonist (thicker line + gradient). Default: first visible. */
  primarySeriesId?: string
  /** Controlled list of hidden series. */
  hiddenSeriesIds?: readonly string[]
  /** Uncontrolled initial hidden series. */
  defaultHiddenSeriesIds?: readonly string[]
  onHiddenSeriesChange?: (hiddenSeriesIds: string[]) => void
  /** Longer labels for the tooltip header (defaults to `labels`). */
  tooltipLabels?: readonly string[]
  /** Status per point. Future points are not plotted; open ones are flagged. */
  pointStatuses?: readonly TrendPointStatus[]
  /** Extra tooltip rows for a point (orders, share of total…). */
  getTooltipRows?: (index: number) => TrendTooltipRow[]
  /** Formats axis ticks. Default: compact in the active locale, with the currency symbol for `unit: 'money'`. */
  formatAxisValue?: (value: number) => string
  /** Whole-number axis ticks, for counts. Default: when the primary series has `unit: 'count'`. */
  integerAxis?: boolean
  /**
   * Most series drawn on this scale. Beyond it the extra series are not drawn
   * and the chart says so. Default: no limit.
   */
  maxSeries?: number
  /** Shows the interactive legend. Default: only with 2+ series. */
  showLegend?: boolean
  /** Fixed plot height in px. Default: responsive to the container width. */
  height?: number
  /** Accessible name of the chart. */
  ariaLabel?: string
  /** Discreet "updating" state: keeps the previous data visible. */
  refreshing?: boolean
  emptyTitle?: string
  emptyDescription?: string
  className?: string
  /** Rendered next to the legend (e.g. view controls). */
  legendAside?: ReactNode
  /**
   * Drill-down: label of the action available for a point (e.g. "Ver las facturas del día"),
   * or `null` when the point has nothing to open. With it, a click (mouse), a second tap on
   * the same point (touch) or Enter (keyboard) calls `onPointSelect`.
   */
  getPointAction?: (index: number) => string | null
  onPointSelect?: (index: number) => void
}

/* ---------- Geometry (pure) ---------- */

export interface TrendPoint {
  x: number
  y: number
}

export interface TrendDomain {
  min: number
  max: number
}

export interface TrendTick {
  value: number
  y: number
}

export interface TrendPlotBox {
  left: number
  right: number
  top: number
  bottom: number
}

export interface TrendSeriesGeometry {
  /** SVG path of the line (may contain several sub-paths around gaps). */
  line: string
  /** SVG path of the area, closed on the zero line. */
  area: string
  /** Coordinates per index; `null` where the point has no figure. */
  points: Array<TrendPoint | null>
  /** Index of the last plotted point, or -1. */
  lastIndex: number
}
