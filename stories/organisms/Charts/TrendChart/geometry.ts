import type {
  TrendDatum,
  TrendDomain,
  TrendInterpolation,
  TrendPlotBox,
  TrendPoint,
  TrendPointStatus,
  TrendRawValue,
  TrendSeriesGeometry,
  TrendTick
} from './types'

/**
 * Pure geometry and data normalization for TrendChart.
 *
 * Nothing here rounds, clamps or rewrites a figure: the numbers produced are
 * SVG coordinates only. The values shown to the user are always the originals.
 */

/**
 * Classifies a raw value without altering it. Negatives are legitimate
 * (a period where refunds exceed sales); unknown and invalid input are kept
 * apart from a real zero instead of being silently turned into one.
 *
 * @param raw - Value as received from the data source.
 * @returns The finite number, or `null` with the reason it is not plottable.
 */
export const normalizeTrendValue = (raw: unknown): TrendDatum => {
  if (raw === null || raw === undefined) return { value: null, state: 'missing' }

  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? { value: raw, state: 'value' } : { value: null, state: 'invalid' }
  }

  if (typeof raw === 'string') {
    const text = raw.trim()
    if (text === '') return { value: null, state: 'missing' }
    const parsed = Number(text)
    return Number.isFinite(parsed) ? { value: parsed, state: 'value' } : { value: null, state: 'invalid' }
  }

  return { value: null, state: 'invalid' }
}

/**
 * Normalizes a series to exactly `length` data, so every series shares the
 * same time scale. Points beyond the source, and points whose status is
 * `future`, are `missing`: a future interval is not a confirmed zero.
 *
 * @param values - Raw series values.
 * @param length - Number of points of the shared scale.
 * @param statuses - Optional status per point.
 * @returns One datum per point.
 */
export const normalizeTrendValues = (
  values: readonly TrendRawValue[] | undefined,
  length: number,
  statuses?: readonly TrendPointStatus[]
): TrendDatum[] => {
  const source = Array.isArray(values) ? values : []
  return Array.from({ length }, (_, index): TrendDatum => {
    if (statuses?.[index] === 'future') return { value: null, state: 'missing' }
    return index < source.length ? normalizeTrendValue(source[index]) : { value: null, state: 'missing' }
  })
}

/**
 * Vertical domain of a set of series. Zero is always inside it, so the area
 * can close on the zero line and positive-only data never shows fake negatives.
 *
 * @param seriesData - Normalized data of every plotted series.
 * @returns The data extent extended to include zero; `{0, 0}` without figures.
 */
export const computeTrendDomain = (seriesData: ReadonlyArray<readonly TrendDatum[]>): TrendDomain => {
  let min = 0
  let max = 0
  for (const data of seriesData) {
    for (const datum of data) {
      if (datum.value === null) continue
      if (datum.value < min) min = datum.value
      if (datum.value > max) max = datum.value
    }
  }
  return { min, max }
}

const NICE_STEPS = [1, 2, 2.5, 5, 10]
const INTEGER_STEPS = [1, 2, 5, 10]
/** Share of a division under which the short side of zero gets no tick of its own. */
const SLIVER_RATIO = 0.4
/** Air left beyond that short side, as a share of a division. */
const SLIVER_MARGIN = 0.1

/**
 * "Nice" axis ticks covering the domain (always including zero). The returned
 * domain is widened to the outer ticks so the data never touches the frame (or,
 * for a short stretch across zero, to the data plus a small margin).
 *
 * @param domain - Data extent.
 * @param targetCount - Approximate number of intervals.
 * @param integer - Whole-number ticks only (counts: never "2,5 orders").
 * @returns Tick values (ascending) and the widened domain.
 */
export const buildTrendTicks = (
  domain: TrendDomain,
  targetCount = 4,
  integer = false
): { values: number[]; domain: TrendDomain } => {
  const span = domain.max - domain.min
  if (!(span > 0)) return { values: [0], domain: { min: 0, max: 0 } }

  const rough = span / Math.max(1, targetCount)
  const magnitude = integer
    ? Math.max(1, 10 ** Math.floor(Math.log10(rough)))
    : 10 ** Math.floor(Math.log10(rough))
  const normalized = rough / magnitude
  const steps = integer ? INTEGER_STEPS : NICE_STEPS
  const step = (steps.find((candidate) => candidate >= normalized - 1e-9) ?? 10) * magnitude

  // A short stretch across zero (one small loss under large sales) keeps its real place on the
  // scale without opening a whole empty division for it.
  const sliver = step * SLIVER_RATIO
  const smallBelow = domain.min < 0 && -domain.min < sliver && domain.max >= step
  const smallAbove = domain.max > 0 && domain.max < sliver && -domain.min >= step
  const first = smallBelow ? 0 : Math.floor(domain.min / step + 1e-9)
  const last = smallAbove ? 0 : Math.ceil(domain.max / step - 1e-9)
  const values: number[] = []
  // Multiplying an integer index avoids the drift of repeated float additions.
  for (let index = first; index <= last; index += 1) values.push(index * step)

  const margin = step * SLIVER_MARGIN
  return {
    values,
    domain: {
      min: smallBelow ? domain.min - margin : first * step,
      max: smallAbove ? domain.max + margin : last * step
    }
  }
}

/**
 * Maps a value to its vertical coordinate.
 *
 * @param value - Data value.
 * @param domain - Axis domain.
 * @param box - Plot box in SVG units.
 * @returns The y coordinate; the bottom of the box for an empty domain.
 */
export const scaleTrendY = (value: number, domain: TrendDomain, box: TrendPlotBox): number => {
  const span = domain.max - domain.min
  if (!(span > 0)) return box.bottom
  return box.bottom - ((value - domain.min) / span) * (box.bottom - box.top)
}

/**
 * Horizontal coordinate of a point. A single point is centered.
 *
 * @param index - Point index.
 * @param count - Number of points of the shared scale.
 * @param box - Plot box in SVG units.
 * @returns The x coordinate.
 */
export const scaleTrendX = (index: number, count: number, box: TrendPlotBox): number => {
  if (count <= 1) return (box.left + box.right) / 2
  return box.left + (index / (count - 1)) * (box.right - box.left)
}

const fmt = (value: number): string => {
  const rounded = Math.round(value * 100) / 100
  return String(Object.is(rounded, -0) ? 0 : rounded)
}

/**
 * Tangents of a monotone cubic interpolation (Steffen, 1990).
 *
 * Unlike a free Bézier/Catmull-Rom spline, each segment stays inside the
 * vertical range of its two end points: no artificial peaks or dips, a flat
 * segment between equal values, and never a fake negative from positive data.
 *
 * @param points - Consecutive points with strictly increasing x.
 * @returns One slope (dy/dx) per point.
 */
export const monotoneTangents = (points: readonly TrendPoint[]): number[] => {
  const count = points.length
  if (count < 2) return points.map(() => 0)

  const secants: number[] = []
  for (let index = 0; index < count - 1; index += 1) {
    const dx = points[index + 1].x - points[index].x
    secants.push(dx !== 0 ? (points[index + 1].y - points[index].y) / dx : 0)
  }

  const tangents: number[] = new Array<number>(count).fill(0)
  for (let index = 1; index < count - 1; index += 1) {
    const s0 = secants[index - 1]
    const s1 = secants[index]
    // A local extreme (or a plateau) gets a horizontal tangent.
    if (s0 * s1 <= 0) continue
    const h0 = points[index].x - points[index - 1].x
    const h1 = points[index + 1].x - points[index].x
    const parabolic = (s0 * h1 + s1 * h0) / (h0 + h1)
    tangents[index] = Math.sign(s0) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(parabolic)) * 2
    // Steffen limiter: never steeper than twice the smaller adjacent secant.
    const limit = 2 * Math.min(Math.abs(s0), Math.abs(s1))
    if (Math.abs(tangents[index]) > limit) tangents[index] = Math.sign(s0) * limit
  }

  // One-sided end tangents, kept between 0 and 1.5× the end secant.
  tangents[0] = count > 2 ? (3 * secants[0] - tangents[1]) / 2 : secants[0]
  tangents[count - 1] = count > 2
    ? (3 * secants[count - 2] - tangents[count - 2]) / 2
    : secants[count - 2]

  return tangents
}

/**
 * Path of one continuous run of points.
 *
 * @param points - Points of the run (no gaps).
 * @param interpolation - Curve type.
 * @returns SVG path commands starting with `M`.
 */
const runPath = (points: readonly TrendPoint[], interpolation: TrendInterpolation): string => {
  if (points.length === 0) return ''
  const [first] = points
  let path = `M ${fmt(first.x)} ${fmt(first.y)}`
  if (points.length === 1) return path

  if (interpolation === 'linear') {
    for (let index = 1; index < points.length; index += 1) {
      path += ` L ${fmt(points[index].x)} ${fmt(points[index].y)}`
    }
    return path
  }

  if (interpolation === 'step') {
    for (let index = 1; index < points.length; index += 1) {
      path += ` H ${fmt(points[index].x)} V ${fmt(points[index].y)}`
    }
    return path
  }

  const tangents = monotoneTangents(points)
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1]
    const to = points[index]
    const third = (to.x - from.x) / 3
    path += ` C ${fmt(from.x + third)} ${fmt(from.y + tangents[index - 1] * third)}`
      + ` ${fmt(to.x - third)} ${fmt(to.y - tangents[index] * third)}`
      + ` ${fmt(to.x)} ${fmt(to.y)}`
  }
  return path
}

/**
 * Splits a series into its continuous runs (a `null` point breaks the line).
 *
 * @param points - Coordinates per index, `null` for gaps.
 * @returns Runs of consecutive points.
 */
export const splitTrendRuns = (points: ReadonlyArray<TrendPoint | null>): TrendPoint[][] => {
  const runs: TrendPoint[][] = []
  let current: TrendPoint[] = []
  for (const point of points) {
    if (point) {
      current.push(point)
    } else if (current.length > 0) {
      runs.push(current)
      current = []
    }
  }
  if (current.length > 0) runs.push(current)
  return runs
}

/**
 * Line path passing exactly through every real point. Gaps are not bridged.
 *
 * @param points - Coordinates per index, `null` for gaps.
 * @param interpolation - Curve type. Default `monotone`.
 * @returns SVG path definition ('' without points).
 */
export const buildTrendLinePath = (
  points: ReadonlyArray<TrendPoint | null>,
  interpolation: TrendInterpolation = 'monotone'
): string => splitTrendRuns(points).map((run) => runPath(run, interpolation)).join(' ')

/**
 * Area path closed on the zero line (not on the bottom edge of the SVG), so a
 * negative stretch is filled between the line and zero.
 *
 * @param points - Coordinates per index, `null` for gaps.
 * @param zeroY - Vertical coordinate of the zero line.
 * @param interpolation - Curve type. Default `monotone`.
 * @returns SVG path definition ('' when no run has 2+ points).
 */
export const buildTrendAreaPath = (
  points: ReadonlyArray<TrendPoint | null>,
  zeroY: number,
  interpolation: TrendInterpolation = 'monotone'
): string => splitTrendRuns(points)
  .filter((run) => run.length > 1)
  .map((run) => {
    const first = run[0]
    const last = run[run.length - 1]
    return `${runPath(run, interpolation)} L ${fmt(last.x)} ${fmt(zeroY)} L ${fmt(first.x)} ${fmt(zeroY)} Z`
  })
  .join(' ')

/**
 * Geometry of one series inside the plot box.
 *
 * @param data - Normalized data of the series.
 * @param domain - Axis domain shared by the plotted series.
 * @param box - Plot box in SVG units.
 * @param interpolation - Curve type.
 * @returns Line, area and per-index coordinates.
 */
export const buildTrendSeriesGeometry = (
  data: readonly TrendDatum[],
  domain: TrendDomain,
  box: TrendPlotBox,
  interpolation: TrendInterpolation = 'monotone'
): TrendSeriesGeometry => {
  const points = data.map((datum, index): TrendPoint | null => (
    datum.value === null
      ? null
      : { x: scaleTrendX(index, data.length, box), y: scaleTrendY(datum.value, domain, box) }
  ))
  let lastIndex = -1
  points.forEach((point, index) => { if (point) lastIndex = index })

  return {
    line: buildTrendLinePath(points, interpolation),
    area: buildTrendAreaPath(points, scaleTrendY(0, domain, box), interpolation),
    points,
    lastIndex
  }
}

/**
 * Ticks with their vertical coordinates.
 *
 * @param values - Tick values.
 * @param domain - Axis domain.
 * @param box - Plot box.
 * @returns Positioned ticks.
 */
export const positionTrendTicks = (
  values: readonly number[],
  domain: TrendDomain,
  box: TrendPlotBox
): TrendTick[] => values.map((value) => ({ value, y: scaleTrendY(value, domain, box) }))

/**
 * Indexes of the x labels that fit without overlapping, evenly spread and
 * always including the first and the last point.
 *
 * @param count - Number of points.
 * @param maxLabels - Labels that fit in the available width.
 * @returns Ascending indexes to label.
 */
export const pickTrendLabelIndexes = (count: number, maxLabels: number): number[] => {
  if (count <= 0) return []
  const capacity = Math.max(1, Math.floor(maxLabels))
  if (count <= capacity) return Array.from({ length: count }, (_, index) => index)
  if (capacity === 1) return [count - 1]
  if (capacity === 2) return [0, count - 1]

  const stride = Math.ceil((count - 1) / (capacity - 1))
  const indexes: number[] = []
  for (let index = 0; index < count - 1; index += stride) indexes.push(index)
  // Drop the label that would collide with the mandatory last one.
  if (indexes.length > 1 && count - 1 - indexes[indexes.length - 1] < stride * 0.75) indexes.pop()
  indexes.push(count - 1)
  return indexes
}

/**
 * Index of the point nearest to a horizontal position.
 *
 * @param x - Horizontal coordinate in SVG units.
 * @param count - Number of points.
 * @param box - Plot box.
 * @returns The nearest index, clamped to the series; -1 without points.
 */
export const nearestTrendIndex = (x: number, count: number, box: TrendPlotBox): number => {
  if (count <= 0) return -1
  if (count === 1) return 0
  const ratio = (x - box.left) / (box.right - box.left)
  return Math.min(count - 1, Math.max(0, Math.round(ratio * (count - 1))))
}

/**
 * Running total of a series, for the "accumulated" view. Sums are done on
 * integer minor units (`scale` per unit) so they stay exact; an unknown point
 * keeps the previous total visible only as unknown, never as a step of zero.
 *
 * @param values - Interval values.
 * @param scale - Minor units per unit (100 for cents, 1 for counts).
 * @returns Accumulated values; `null` where the interval is unknown.
 */
export const accumulateTrendValues = (
  values: readonly TrendRawValue[],
  scale = 100
): Array<number | null> => {
  let total = 0
  return values.map((raw) => {
    const { value } = normalizeTrendValue(raw)
    if (value === null) return null
    total += Math.round(value * scale)
    return total / scale
  })
}
