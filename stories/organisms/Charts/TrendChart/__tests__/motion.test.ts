import { buildTrendLinePath, buildTrendTicks, computeTrendDomain } from '../geometry'
import {
  alignTrendKeys, createTrendTransition, easeTrend, placeTrend, sameTrendDrawing, settleTrendDrawing,
  type TrendDrawing, type TrendFrame
} from '../motion'

/** Reproducible pseudo-random numbers (mulberry32). */
const randomFrom = (seed: number) => (): number => {
  seed = (seed + 0x6D2B79F5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const BOX = { left: 60, right: 760, top: 14, bottom: 244 }

const draw = (keys: string[], series: Record<string, Array<number | null>>, unit = 'money'): TrendDrawing => {
  const { domain } = buildTrendTicks(computeTrendDomain(Object.values(series).map((values) => (
    values.map((value) => ({ value, state: value === null ? 'missing' as const : 'value' as const }))
  ))))
  // All zeros: an empty domain rests on the baseline, as in `toTrendDrawing`.
  const step = domain.max > domain.min ? -(BOX.bottom - BOX.top) / (domain.max - domain.min) : 0
  return {
    keys,
    unit,
    x: keys.length > 1 ? { origin: BOX.left, step: (BOX.right - BOX.left) / (keys.length - 1) } : { origin: (BOX.left + BOX.right) / 2, step: 0 },
    y: { origin: BOX.bottom + step * -domain.min, step },
    series: Object.keys(series).map((id) => ({ id, curve: 'monotone', values: series[id] }))
  }
}

const days = (from: number, count: number): string[] => Array.from({ length: count }, (_, index) => `day:${from + index}`)
const numbersOf = (d: string): number[] => (d.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number)
const pathsOf = (frame: TrendFrame): string[] => frame.series.map((item) => buildTrendLinePath(item.points, item.curve))

describe('alignTrendKeys', () => {
  it('aligns windows of the same calendar and rejects unrelated dates', () => {
    expect(alignTrendKeys(days(10, 7), days(10, 7))).toBe(0)
    expect(alignTrendKeys(days(10, 7), days(12, 7))).toBe(2)
    expect(alignTrendKeys(days(10, 7), days(4, 30))).toBe(-6)
    expect(alignTrendKeys(days(10, 7), days(40, 7))).toBeNull()
    expect(alignTrendKeys(['day:1', 'day:2', 'day:4'], ['day:1', 'day:2', 'day:3', 'day:4'])).toBeNull()
    expect(alignTrendKeys(['a', 'a'], ['a', 'b'])).toBeNull()
  })
})

describe('createTrendTransition', () => {
  it('starts exactly on the visible frame and ends on the target', () => {
    const from = settleTrendDrawing(draw(days(10, 7), { net: [10, 50, 20, 0, 80, 40, 30] }))
    const target = draw(days(10, 7), { net: [90, 5, 20, 60, 10, 40, 300] })
    const transition = createTrendTransition(from, target)
    expect(transition.kind).toBe('keyed')
    expect(pathsOf(transition.at(0))).toEqual(pathsOf(from))
    expect(pathsOf(transition.at(1))).toEqual(pathsOf(settleTrendDrawing(target)))
  })

  it('moves each date to its own place when the window slides', () => {
    const from = settleTrendDrawing(draw(days(10, 7), { net: [10, 20, 30, 40, 50, 60, 100] }))
    const target = draw(days(12, 7), { net: [30, 40, 50, 60, 100, 10, 20] })
    const transition = createTrendTransition(from, target)
    expect(transition.kind).toBe('keyed')
    const start = transition.at(0)
    const at = start.keys!.indexOf('day:12')
    // day:12 was the third point of the old window.
    expect(start.series[0].points[at]!.x).toBeCloseTo(from.series[0].points[2]!.x, 6)
    expect(start.series[0].points[at]!.y).toBeCloseTo(from.series[0].points[2]!.y, 6)
  })

  it('keeps the visible x and y of a newly entering date when interrupted', () => {
    const first = settleTrendDrawing(draw(days(1, 4), { net: [10, 20, null, null] }))
    const withNewDate = draw(days(1, 4), { net: [10, 20, 30, 40] })
    const visible = createTrendTransition(first, withNewDate).at(0.3)
    const next = draw(days(1, 4), { net: [12, 25, 27, 55] })
    const restarted = createTrendTransition(visible, next).at(0)
    expect(restarted.keys).toEqual(visible.keys)
    restarted.series[0].points.forEach((point, index) => {
      expect(point?.x).toBeCloseTo(visible.series[0].points[index]?.x ?? 0, 6)
      expect(point?.y).toBeCloseTo(visible.series[0].points[index]?.y ?? 0, 6)
    })
  })

  it('deforms the outline when the dates are unrelated, without pairing by index', () => {
    const from = settleTrendDrawing(draw(days(10, 7), { net: [10, 20, 30, 40, 50, 60, 100] }))
    const transition = createTrendTransition(from, draw(['month:1', 'month:2', 'month:3'], { net: [500, 100, 900] }))
    expect(transition.kind).toBe('morph')
    expect(transition.previousX).toBeNull()
    const middle = transition.at(0.5)
    expect(middle.keys).toBeNull()
    expect(middle.series[0].values).toBeNull()
  })

  it('does not compare values of different units', () => {
    const from = settleTrendDrawing(draw(days(1, 4), { net: [1000, 2000, 3000, 4000] }))
    const transition = createTrendTransition(from, draw(days(1, 4), { orders: [1, 2, 3, 4] }, 'count'))
    expect(transition.previousY).toBeNull()
    expect(transition.at(0.5).series.map((item) => [item.id, item.leaving]).sort()).toEqual([['net', true], ['orders', false]])
  })

  it('never leaves the plot when only the magnitude changes a lot (accumulated, another filter)', () => {
    const from = settleTrendDrawing(draw(days(1, 3), { net: [100, 50, 100] }))
    const target = draw(days(1, 3), { net: [3000, 100, 2900] })
    const settled = settleTrendDrawing(target)
    const transition = createTrendTransition(from, target)
    const top = Math.min(...[...from.series[0].points, ...settled.series[0].points].map((point) => point!.y))
    for (let step = 0; step <= 20; step += 1) {
      transition.at(step / 20).series[0].points.forEach((point) => { expect(point!.y).toBeGreaterThanOrEqual(top - 0.01) })
    }
    // Interrupted half way, the next one starts from the visible height.
    const visible = transition.at(0.4)
    const again = createTrendTransition(visible, draw(days(1, 3), { net: [7, 8, 9] })).at(0)
    again.series[0].points.forEach((point, index) => { expect(point!.y).toBeCloseTo(visible.series[0].points[index]!.y, 6) })
  })

  it('lands on the exact drawing when the window slides', () => {
    const target = draw(days(12, 7), { net: [1, 2, 3, 4, 5, 6, 7] })
    const from = settleTrendDrawing(draw(days(10, 7), { net: [9, 8, 7, 6, 5, 4, 3] }))
    expect(createTrendTransition(from, target).at(1)).toEqual(settleTrendDrawing(target))
  })

  it('stays finite and inside the two drawings for random data, periods, gaps and interruptions', () => {
    const random = randomFrom(20261229)
    const some = (count: number, scale: number, negatives: boolean): Array<number | null> => Array.from({ length: count }, () => {
      if (random() < 0.08) return null
      if (random() < 0.2) return 0
      return Math.round((random() - (negatives ? 0.3 : 0)) * scale)
    })
    let frame: TrendFrame | null = null
    let negativesBefore = false
    const problems: string[] = []
    for (let round = 0; round < 400; round += 1) {
      const count = 1 + Math.floor(random() * 60)
      const negatives = random() < 0.3
      const drawing = draw(days(Math.floor(random() * 40), count), {
        net: some(count, 10 ** (2 + Math.floor(random() * 8)), negatives),
        ...(random() < 0.5 ? { gross: some(count, 5000, negatives) } : {})
      })
      if (frame === null) { frame = settleTrendDrawing(drawing); negativesBefore = negatives; continue }
      const transition = createTrendTransition(frame, drawing)
      const settled = settleTrendDrawing(drawing)
      const ys = [frame, settled].flatMap((item) => item.series.flatMap((serie) => serie.points)).filter(Boolean).map((point) => point!.y)
      const low = Math.max(...ys)
      const high = Math.min(...ys)
      for (const progress of [0, 0.13, 0.5, 0.87, 1]) {
        const current = transition.at(progress)
        for (const serie of current.series) {
          const path = buildTrendLinePath(serie.points, serie.curve)
          if (/NaN|Infinity|undefined/.test(path)) problems.push(`${round}: not finite`)
          // Bézier control points included: the curve lives inside their hull, so it cannot cross zero.
          const heights = numbersOf(path).filter((_, index) => index % 2 === 1)
          const positive = !negatives && !negativesBefore
          const floor = transition.kind === 'morph' ? low : positive ? placeTrend(current.y, 0) : Infinity
          if (Math.max(...heights) > floor + 0.02) problems.push(`${round}: below the floor`)
          // A bucket that leaves goes to its place on the new scale, maybe out of the plot (it is clipped).
          const stays = transition.kind === 'morph' || ((current.keys ?? []).length === drawing.keys.length && frame.keys?.length === drawing.keys.length)
          if (stays && !serie.leaving && Math.min(...heights) < high - 0.02) problems.push(`${round}: over the ceiling`)
        }
      }
      // Half of the times the next change interrupts this one.
      const interrupted = random() < 0.5
      frame = interrupted ? transition.at(random()) : settled
      negativesBefore = interrupted ? negatives || negativesBefore : negatives
    }
    expect(problems).toEqual([])
  })
})

describe('sameTrendDrawing', () => {
  it('ignores equal data in new arrays and detects one changed value', () => {
    const base = draw(days(1, 3), { net: [1, null, 3] })
    expect(sameTrendDrawing(base, draw(days(1, 3), { net: [1, null, 3] }))).toBe(true)
    expect(sameTrendDrawing(base, draw(days(1, 3), { net: [1, 0, 3] }))).toBe(false)
  })
})

describe('easeTrend', () => {
  it('is monotone and never rebounds', () => {
    let last = 0
    for (let step = 0; step <= 100; step += 1) {
      const value = easeTrend(step / 100)
      expect(value).toBeGreaterThanOrEqual(last)
      expect(value).toBeLessThanOrEqual(1)
      last = value
    }
    expect(easeTrend(2)).toBe(1)
  })
})
