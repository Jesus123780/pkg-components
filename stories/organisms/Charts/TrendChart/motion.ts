import { monotoneTangents, splitTrendRuns } from './geometry'
import type { TrendInterpolation, TrendPoint } from './types'

/**
 * Pure math of the transition between two drawings of a trend chart.
 *
 * Only screen geometry is interpolated. No figure is created, rounded or
 * announced from here: tooltips, tables and totals keep reading the originals.
 *
 * Two strategies, chosen from the identity of the points:
 * - `keyed`: both drawings share buckets (same keys, or a window that slides or
 *   widens over the same calendar). Every bucket travels to its own new place.
 * - `morph`: unrelated dates or another granularity. Points are never paired by
 *   index; the outline of the old line deforms into the outline of the new one.
 *
 * Each frame is bounded by its two drawings, so a transition cannot show a peak,
 * a dip or a negative stretch that neither of them has.
 */

/** Pixel position of a magnitude: `origin + step × value`. */
export interface TrendAffine {
  origin: number
  step: number
}

export interface TrendDrawingSeries {
  id: string
  curve: TrendInterpolation
  /** One value per key; `null` breaks the line. */
  values: ReadonlyArray<number | null>
}

/** What is on screen once a transition ends. */
export interface TrendDrawing {
  keys: readonly string[]
  /** Unit of the vertical scale. */
  unit: string
  /** Position of a key ordinal. */
  x: TrendAffine
  /** Position of a value. */
  y: TrendAffine
  series: readonly TrendDrawingSeries[]
}

export interface TrendFrameSeries {
  id: string
  points: ReadonlyArray<TrendPoint | null>
  curve: TrendInterpolation
  opacity: number
  /** The target no longer has it: it is fading out. */
  leaving: boolean
  /** Values behind the points, per key; null when the outline was resampled. */
  values: ReadonlyArray<number | null> | null
}

/** What is on screen at an instant. */
export interface TrendFrame {
  /** Null while the outline is resampled: its points are not buckets. */
  keys: readonly string[] | null
  unit: string
  x: TrendAffine
  y: TrendAffine
  series: readonly TrendFrameSeries[]
}

export type TrendTransitionKind = 'keyed' | 'morph'

export interface TrendTransition {
  kind: TrendTransitionKind
  /** Frame at an eased progress in [0, 1]. */
  at: (progress: number) => TrendFrame
  /** Horizontal place in the previous drawing of an ordinal of the new one; null when dates are unrelated. */
  previousX: TrendAffine | null
  /** Previous vertical scale; null when the unit changed (values are not comparable). */
  previousY: TrendAffine | null
}

/** Beyond this zoom ratio a pan is only a blur: the outline is deformed instead. */
const MAX_ZOOM = 5
/** Distance between samples of a resampled outline, in px. */
const SAMPLE_STEP = 5

const lerp = (from: number, to: number, progress: number): number => from + (to - from) * progress

const lerpAffine = (from: TrendAffine, to: TrendAffine, progress: number): TrendAffine => ({
  origin: lerp(from.origin, to.origin, progress),
  step: lerp(from.step, to.step, progress)
})

export const placeTrend = (scale: TrendAffine, value: number): number => scale.origin + scale.step * value

/** Decelerating curve without rebound; quadratic, so a wide pan does not cross the plot in its first frames. */
export const easeTrend = (progress: number): number => 1 - (1 - Math.min(1, Math.max(0, progress))) ** 2

/**
 * Settled frame of a drawing.
 *
 * @param drawing - Drawing.
 * @returns Its points on screen.
 */
export const settleTrendDrawing = (drawing: TrendDrawing): TrendFrame => ({
  keys: drawing.keys,
  unit: drawing.unit,
  x: drawing.x,
  y: drawing.y,
  series: drawing.series.map((item) => ({
    id: item.id,
    curve: item.curve,
    opacity: 1,
    leaving: false,
    values: item.values,
    points: item.values.map((value, index) => (
      value === null ? null : { x: placeTrend(drawing.x, index), y: placeTrend(drawing.y, value) }
    ))
  }))
})

/**
 * Offset between two key lists that are windows of one sequence.
 *
 * @param previous - Keys on screen.
 * @param next - Keys of the target.
 * @returns `ordinalInPrevious − ordinalInNext`, or null when they do not line up.
 */
export const alignTrendKeys = (previous: readonly string[], next: readonly string[]): number | null => {
  if (previous.length === 0 || next.length === 0) return null
  const ordinals = new Map(previous.map((key, index) => [key, index]))
  if (ordinals.size !== previous.length) return null

  let offset: number | null = null
  let shared = 0
  for (let index = 0; index < next.length; index += 1) {
    const ordinal = ordinals.get(next[index])
    if (ordinal === undefined) continue
    if (offset === null) offset = ordinal - index
    else if (offset !== ordinal - index) return null
    shared += 1
  }
  if (offset === null) return null
  // Inside the overlap every key must match: a hole means another sequence.
  const overlap = Math.min(previous.length, next.length + offset) - Math.max(0, offset)
  return shared === overlap ? offset : null
}

/**
 * Height of a drawn run at a horizontal position (same curve as the SVG path).
 *
 * @param run - Consecutive points with increasing x.
 * @param curve - Curve between points.
 * @param x - Horizontal position; clamped to the run.
 * @param tangents - Precomputed tangents for `monotone`.
 * @returns The y coordinate.
 */
export const evaluateTrendRun = (
  run: readonly TrendPoint[],
  curve: TrendInterpolation,
  x: number,
  tangents: readonly number[] = curve === 'monotone' ? monotoneTangents(run) : []
): number => {
  const last = run.length - 1
  if (x <= run[0].x) return run[0].y
  if (x >= run[last].x) return run[last].y

  let low = 0
  let high = last
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (run[middle].x <= x) low = middle
    else high = middle
  }
  const from = run[low]
  const to = run[high]
  const width = to.x - from.x
  if (!(width > 0) || curve === 'step') return from.y
  const t = (x - from.x) / width
  if (curve === 'linear') return lerp(from.y, to.y, t)

  // Cubic Hermite: the Bézier drawn by `runPath` has its controls at thirds, so x is linear in t.
  const t2 = t * t
  const t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * from.y
    + (t3 - 2 * t2 + t) * width * tangents[low]
    + (3 * t2 - 2 * t3) * to.y
    + (t3 - t2) * width * tangents[high]
}

interface Outline {
  from: number
  to: number
  at: (x: number) => number
}

/** Continuous reading of a drawn series; inside a gap it answers the nearest drawn end. */
const outlineOf = (points: ReadonlyArray<TrendPoint | null>, curve: TrendInterpolation): Outline | null => {
  const runs = splitTrendRuns(points).map((run) => ({ run, tangents: curve === 'monotone' ? monotoneTangents(run) : [] }))
  if (runs.length === 0) return null
  const lastRun = runs[runs.length - 1].run
  return {
    from: runs[0].run[0].x,
    to: lastRun[lastRun.length - 1].x,
    at: (x) => {
      let nearest = runs[0]
      let distance = Infinity
      for (const candidate of runs) {
        const start = candidate.run[0].x
        const end = candidate.run[candidate.run.length - 1].x
        const gap = x < start ? start - x : x > end ? x - end : 0
        if (gap < distance) { nearest = candidate; distance = gap }
        if (gap === 0) break
      }
      return evaluateTrendRun(nearest.run, curve, x, nearest.tangents)
    }
  }
}

/** Pairs of positions (previous, next) that deform one outline into another, with gaps kept. */
const samplePairs = (
  previous: Outline,
  points: ReadonlyArray<TrendPoint | null>,
  curve: TrendInterpolation
): Array<{ from: TrendPoint, to: TrendPoint } | null> => {
  const next = outlineOf(points, curve)
  if (next === null) return []
  const width = next.to - next.from
  const backwards = (x: number): number => (
    width > 0 ? previous.from + ((x - next.from) / width) * (previous.to - previous.from) : previous.to
  )

  const pairs: Array<{ from: TrendPoint, to: TrendPoint } | null> = []
  splitTrendRuns(points).forEach((run, runIndex) => {
    if (runIndex > 0) pairs.push(null)
    const start = run[0].x
    const end = run[run.length - 1].x
    const xs = run.map((point) => point.x)
    for (let x = start + SAMPLE_STEP; x < end; x += SAMPLE_STEP) xs.push(x)
    xs.sort((a, b) => a - b)
    const tangents = curve === 'monotone' ? monotoneTangents(run) : []
    xs.forEach((x) => {
      const source = backwards(x)
      pairs.push({ from: { x: source, y: previous.at(source) }, to: { x, y: evaluateTrendRun(run, curve, x, tangents) } })
    })
  })
  return pairs
}

const fadeOut = (item: TrendFrameSeries, progress: number): TrendFrameSeries =>
  ({ ...item, leaving: true, opacity: item.opacity * (1 - progress) })

const morphTransition = (previous: TrendFrame, target: TrendDrawing): TrendTransition => {
  const settled = settleTrendDrawing(target)
  const before = new Map(previous.series.map((item) => [item.id, item]))
  const sameUnit = previous.unit === target.unit
  const tracks = settled.series.map((item) => {
    const old = before.get(item.id)
    const outline = old && sameUnit ? outlineOf(old.points, old.curve) : null
    return { item, opacity: outline ? old?.opacity ?? 1 : 0, pairs: outline ? samplePairs(outline, item.points, item.curve) : null }
  })
  const kept = new Set(tracks.filter((track) => track.pairs !== null).map((track) => track.item.id))
  const gone = previous.series.filter((item) => !kept.has(item.id))

  return {
    kind: 'morph',
    previousX: null,
    previousY: sameUnit ? previous.y : null,
    at: (progress) => {
      if (progress >= 1) return settled
      return {
        keys: null,
        unit: target.unit,
        x: target.x,
        y: sameUnit ? lerpAffine(previous.y, target.y, progress) : target.y,
        series: [
          ...tracks.map(({ item, opacity, pairs }): TrendFrameSeries => (pairs === null
            ? { ...item, opacity: progress }
            : {
                ...item,
                curve: 'linear',
                values: null,
                opacity: lerp(opacity, 1, progress),
                points: pairs.map((pair) => pair && {
                  x: lerp(pair.from.x, pair.to.x, progress),
                  y: lerp(pair.from.y, pair.to.y, progress)
                })
              })),
          ...gone.map((item) => fadeOut(item, progress))
        ]
      }
    }
  }
}

const keyedTransition = (
  previous: TrendFrame & { keys: readonly string[] },
  target: TrendDrawing,
  offset: number
): TrendTransition => {
  const settled = settleTrendDrawing(target)
  // The previous horizontal scale, read with the ordinals of the new keys.
  const previousX: TrendAffine = { origin: placeTrend(previous.x, offset), step: previous.x.step }
  const first = Math.min(0, -offset)
  const last = Math.max(target.keys.length, previous.keys.length - offset) - 1
  const ordinals = Array.from({ length: last - first + 1 }, (_, index) => first + index)
  const keys = ordinals.map((ordinal) => target.keys[ordinal] ?? previous.keys[ordinal + offset])
  const inTarget = (ordinal: number): boolean => ordinal >= 0 && ordinal < target.keys.length
  const inPrevious = (ordinal: number): boolean => ordinal + offset >= 0 && ordinal + offset < previous.keys.length

  type Track = { ordinal: number, from: number, to: number, fromX: number, inPlace?: boolean } | null
  const before = new Map(previous.series.map((item) => [item.id, item]))

  const track = (
    now: ReadonlyArray<number | null> | null,
    old: ReadonlyArray<number | null> | null,
    oldPoints: ReadonlyArray<TrendPoint | null> | null
  ): Track[] => {
    let anchor: { x: number, value: number } | null = null
    return ordinals.map((ordinal): Track => {
      const next = now && inTarget(ordinal) ? now[ordinal] : undefined
      const past = old && inPrevious(ordinal) ? old[ordinal + offset] : undefined
      const pastPoint = oldPoints && inPrevious(ordinal) ? oldPoints[ordinal + offset] : null
      if (typeof past === 'number') anchor = { x: pastPoint?.x ?? placeTrend(previousX, ordinal), value: past }
      // The target says "no figure": the gap opens at once, nothing is invented in between.
      if (next === null) return null
      if (next === undefined) return typeof past === 'number' ? { ordinal, from: past, to: past, fromX: pastPoint?.x ?? placeTrend(previousX, ordinal) } : null
      if (typeof past === 'number') return { ordinal, from: past, to: next, fromX: pastPoint?.x ?? placeTrend(previousX, ordinal) }
      // A bucket that just got its first figure grows from the end of the line.
      if (past === null && anchor !== null) return { ordinal, from: anchor.value, to: next, fromX: anchor.x }
      // New on dates already shown: it appears where it belongs. A bucket that enters the window comes with the scale.
      return { ordinal, from: next, to: next, fromX: placeTrend(target.x, ordinal), inPlace: old === null || past === null }
    })
  }

  const tracks = target.series.map((item) => {
    const old = before.get(item.id)
    return { id: item.id, curve: item.curve, leaving: false, from: old?.opacity ?? 0, to: 1, items: track(item.values, old?.values ?? null, old?.points ?? null) }
  })
  const present = new Set(target.series.map((item) => item.id))
  const gone = previous.series.filter((item) => !present.has(item.id)).map((item) => (
    { id: item.id, curve: item.curve, leaving: true, from: item.opacity, to: 0, items: track(null, item.values, item.points) }
  ))

  return {
    kind: 'keyed',
    previousX,
    previousY: previous.y,
    at: (progress) => {
      if (progress >= 1) return settled
      const x = lerpAffine(previousX, target.x, progress)
      const y = lerpAffine(previous.y, target.y, progress)
      return {
        keys,
        unit: target.unit,
        // Rebased so the first key of the union is ordinal 0.
        x: { origin: placeTrend(x, first), step: x.step },
        y,
        series: [...tracks, ...gone].map((item): TrendFrameSeries => {
          // Heights travel in pixels: moving the value and the scale apart multiplies two motions and
          // throws the line out of the plot when the magnitude changes a lot.
          const heights = item.items.map((entry) => (
            entry === null ? null : lerp(placeTrend(entry.inPlace ? target.y : previous.y, entry.from), placeTrend(target.y, entry.to), progress)
          ))
          // Read back on the moving scale, so an interruption starts exactly from this height.
          const values = heights.map((height) => {
            if (height === null) return null
            return y.step === 0 ? 0 : (height - y.origin) / y.step
          })
          return {
            id: item.id,
            curve: item.curve,
            leaving: item.leaving,
            opacity: lerp(item.from, item.to, progress),
            values,
            points: item.items.map((entry, index) => (entry === null
              ? null
              : { x: lerp(entry.fromX, placeTrend(target.x, entry.ordinal), progress), y: heights[index] as number }))
          }
        })
      }
    }
  }
}

/**
 * Transition from what is on screen right now (settled or half way) to a drawing.
 *
 * @param previous - Current frame.
 * @param target - Drawing to reach.
 * @returns The transition.
 */
export const createTrendTransition = (previous: TrendFrame, target: TrendDrawing): TrendTransition => {
  if (previous.keys !== null && previous.unit === target.unit) {
    const offset = alignTrendKeys(previous.keys, target.keys)
    const zoom = previous.x.step > 0 && target.x.step > 0
      ? Math.max(previous.x.step / target.x.step, target.x.step / previous.x.step)
      : 1
    if (offset !== null && zoom <= MAX_ZOOM) {
      return keyedTransition(previous as TrendFrame & { keys: readonly string[] }, target, offset)
    }
  }
  return morphTransition(previous, target)
}

const sameAffine = (a: TrendAffine, b: TrendAffine): boolean => a.origin === b.origin && a.step === b.step

const sameList = (a: ReadonlyArray<unknown>, b: ReadonlyArray<unknown>): boolean =>
  a === b || (a.length === b.length && a.every((item, index) => Object.is(item, b[index])))

/**
 * Whether two drawings put the same ink in the same place (a host re-render with equal data must not animate).
 *
 * @param a - Drawing.
 * @param b - Drawing.
 * @returns True when nothing moves between them.
 */
export const sameTrendDrawing = (a: TrendDrawing, b: TrendDrawing): boolean =>
  a === b || (
    a.unit === b.unit && sameAffine(a.x, b.x) && sameAffine(a.y, b.y) && sameList(a.keys, b.keys) &&
    a.series.length === b.series.length &&
    a.series.every((item, index) => {
      const other = b.series[index]
      return item.id === other.id && item.curve === other.curve && sameList(item.values, other.values)
    })
  )
