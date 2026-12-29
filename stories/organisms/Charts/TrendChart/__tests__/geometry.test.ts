import {
  accumulateTrendValues,
  buildTrendAreaPath,
  buildTrendLinePath,
  buildTrendSeriesGeometry,
  buildTrendTicks,
  computeTrendDomain,
  monotoneTangents,
  nearestTrendIndex,
  normalizeTrendValue,
  normalizeTrendValues,
  pickTrendLabelIndexes,
  scaleTrendX,
  scaleTrendY
} from '../geometry'
import type { TrendPlotBox, TrendPoint } from '../types'

const BOX: TrendPlotBox = { left: 50, right: 650, top: 20, bottom: 220 }

/** Samples every cubic segment of a path and returns the sampled points per segment. */
const sampleSegments = (path: string, steps = 40): Array<{ from: TrendPoint, to: TrendPoint, samples: TrendPoint[] }> => {
  const numbers = (text: string): number[] => text.trim().split(/\s+/).map(Number)
  const segments: Array<{ from: TrendPoint, to: TrendPoint, samples: TrendPoint[] }> = []
  let cursor: TrendPoint = { x: 0, y: 0 }
  const pattern = /([MCL])([^MCLZ]*)/g
  let match: RegExpExecArray | null = pattern.exec(path)
  for (; match !== null; match = pattern.exec(path)) {
    const values = numbers(match[2])
    if (match[1] === 'M' || match[1] === 'L') {
      cursor = { x: values[0], y: values[1] }
      continue
    }
    const [x1, y1, x2, y2, x3, y3] = values
    const from = cursor
    const to = { x: x3, y: y3 }
    const samples: TrendPoint[] = []
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps
      const u = 1 - t
      samples.push({
        x: u ** 3 * from.x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * to.x,
        y: u ** 3 * from.y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * to.y
      })
    }
    segments.push({ from, to, samples })
    cursor = to
  }
  return segments
}

const toPoints = (values: number[]): TrendPoint[] => {
  const domain = buildTrendTicks(computeTrendDomain([normalizeTrendValues(values, values.length)])).domain
  return values.map((value, index) => ({
    x: scaleTrendX(index, values.length, BOX),
    y: scaleTrendY(value, domain, BOX)
  }))
}

describe('normalizeTrendValue', () => {
  it('keeps real figures untouched, including zero and negatives', () => {
    expect(normalizeTrendValue(0)).toEqual({ value: 0, state: 'value' })
    expect(normalizeTrendValue(-1250.5)).toEqual({ value: -1250.5, state: 'value' })
    expect(normalizeTrendValue('35001.80')).toEqual({ value: 35001.8, state: 'value' })
    expect(normalizeTrendValue('-0.01')).toEqual({ value: -0.01, state: 'value' })
  })

  it('separates unknown from invalid and never turns either into zero', () => {
    expect(normalizeTrendValue(null)).toEqual({ value: null, state: 'missing' })
    expect(normalizeTrendValue(undefined)).toEqual({ value: null, state: 'missing' })
    expect(normalizeTrendValue('  ')).toEqual({ value: null, state: 'missing' })
    expect(normalizeTrendValue(Number.NaN)).toEqual({ value: null, state: 'invalid' })
    expect(normalizeTrendValue(Number.POSITIVE_INFINITY)).toEqual({ value: null, state: 'invalid' })
    expect(normalizeTrendValue('12abc')).toEqual({ value: null, state: 'invalid' })
    expect(normalizeTrendValue({})).toEqual({ value: null, state: 'invalid' })
  })
})

describe('normalizeTrendValues', () => {
  it('aligns every series to the shared scale and blanks future points', () => {
    const data = normalizeTrendValues([10, 0, 30, 0], 5, ['closed', 'closed', 'open', 'future', 'future'])
    expect(data.map((datum) => datum.value)).toEqual([10, 0, 30, null, null])
    expect(data[1].state).toBe('value')
    expect(data[3].state).toBe('missing')
  })

  it('returns only unknown points for a missing series', () => {
    expect(normalizeTrendValues(undefined, 2)).toEqual([
      { value: null, state: 'missing' },
      { value: null, state: 'missing' }
    ])
  })
})

describe('domain and ticks', () => {
  it('always contains zero and never invents a negative range', () => {
    expect(computeTrendDomain([normalizeTrendValues([5, 20, 12], 3)])).toEqual({ min: 0, max: 20 })
    expect(computeTrendDomain([normalizeTrendValues([-8, 20], 2)])).toEqual({ min: -8, max: 20 })
    expect(computeTrendDomain([normalizeTrendValues([-8, -2], 2)])).toEqual({ min: -8, max: 0 })
  })

  it('spans every plotted series', () => {
    const domain = computeTrendDomain([
      normalizeTrendValues([10, 40], 2),
      normalizeTrendValues([-15, 90], 2)
    ])
    expect(domain).toEqual({ min: -15, max: 90 })
  })

  it('builds nice ticks that include zero and cover the data', () => {
    const { values, domain } = buildTrendTicks({ min: 0, max: 93000 })
    expect(values[0]).toBe(0)
    expect(values).toContain(0)
    expect(domain.max).toBeGreaterThanOrEqual(93000)
    expect(values.every((value, index) => index === 0 || value > values[index - 1])).toBe(true)

    const negative = buildTrendTicks({ min: -12000, max: 30000 })
    expect(negative.values).toContain(0)
    expect(negative.domain.min).toBeLessThanOrEqual(-12000)
    expect(negative.domain.max).toBeGreaterThanOrEqual(30000)
  })

  it('uses whole-number ticks for counts', () => {
    expect(buildTrendTicks({ min: 0, max: 10 }).values).toEqual([0, 2.5, 5, 7.5, 10])
    expect(buildTrendTicks({ min: 0, max: 10 }, 4, true).values).toEqual([0, 5, 10])
    expect(buildTrendTicks({ min: 0, max: 3 }, 4, true).values).toEqual([0, 1, 2, 3])
    expect(buildTrendTicks({ min: 0, max: 1 }, 4, true).values).toEqual([0, 1])
    expect(buildTrendTicks({ min: -2, max: 7 }, 4, true).values.every(Number.isInteger)).toBe(true)
  })

  it('collapses to a single zero tick for a period without movement', () => {
    expect(buildTrendTicks({ min: 0, max: 0 })).toEqual({ values: [0], domain: { min: 0, max: 0 } })
    expect(scaleTrendY(0, { min: 0, max: 0 }, BOX)).toBe(BOX.bottom)
  })

  it('has no floating point drift on decimal steps', () => {
    const { values } = buildTrendTicks({ min: 0, max: 0.9 })
    expect(values).toEqual(values.map((value) => Number(value.toFixed(10))))
  })
})

describe('monotone interpolation', () => {
  const spike = [0, 0, 0, 0, 85000, 0, 0, 12000, 12000, 3000, 0]

  it('passes exactly through every real point', () => {
    const points = toPoints(spike)
    const segments = sampleSegments(buildTrendLinePath(points))
    expect(segments).toHaveLength(points.length - 1)
    segments.forEach((segment, index) => {
      expect(segment.from.x).toBeCloseTo(points[index].x, 1)
      expect(segment.from.y).toBeCloseTo(points[index].y, 1)
      expect(segment.to.x).toBeCloseTo(points[index + 1].x, 1)
      expect(segment.to.y).toBeCloseTo(points[index + 1].y, 1)
    })
  })

  it('never leaves the range of the two end points of a segment (no fake peaks or dips)', () => {
    const datasets = [
      spike,
      [0, 100, 0, 100, 0],
      [5, 5, 5, 900, 5, 5],
      [1, 2, 4, 8, 16, 32, 1],
      [-50, 20, -30, 0, 0, 75],
      [300, 0, 0, 0, 0, 0]
    ]
    for (const values of datasets) {
      const segments = sampleSegments(buildTrendLinePath(toPoints(values)))
      expect(segments).toHaveLength(values.length - 1)
      for (const segment of segments) {
        const low = Math.min(segment.from.y, segment.to.y) - 0.011
        const high = Math.max(segment.from.y, segment.to.y) + 0.011
        for (const sample of segment.samples) {
          expect(sample.y).toBeGreaterThanOrEqual(low)
          expect(sample.y).toBeLessThanOrEqual(high)
        }
      }
    }
  })

  it('never draws below zero for non-negative data', () => {
    const points = toPoints(spike)
    const zeroY = Math.max(...points.map((point) => point.y))
    const segments = sampleSegments(buildTrendLinePath(points))
    expect(segments.length).toBeGreaterThan(0)
    for (const segment of segments) {
      for (const sample of segment.samples) expect(sample.y).toBeLessThanOrEqual(zeroY + 0.011)
    }
  })

  it('keeps a segment between two equal values perfectly flat', () => {
    const points = toPoints([0, 0, 40, 40, 10, 10])
    const segments = sampleSegments(buildTrendLinePath(points))
    for (const index of [0, 2, 4]) {
      for (const sample of segments[index].samples) expect(sample.y).toBeCloseTo(points[index].y, 1)
    }
  })

  it('gives local extremes a horizontal tangent', () => {
    const tangents = monotoneTangents([{ x: 0, y: 0 }, { x: 1, y: 10 }, { x: 2, y: 0 }, { x: 3, y: 0 }])
    expect(tangents[1]).toBe(0)
    expect(tangents[2]).toBe(0)
    expect(tangents[3]).toBe(0)
  })

  it('draws real negatives below the zero line', () => {
    const values = [20, -30, 10]
    const points = toPoints(values)
    const domain = buildTrendTicks({ min: -30, max: 20 }).domain
    const zeroY = scaleTrendY(0, domain, BOX)
    expect(points[1].y).toBeGreaterThan(zeroY)
    expect(points[0].y).toBeLessThan(zeroY)
  })

  it('supports linear and step alternatives', () => {
    const points = toPoints([0, 10, 5])
    expect(buildTrendLinePath(points, 'linear')).toMatch(/^M [\d. ]+ L [\d. ]+ L [\d. ]+$/)
    expect(buildTrendLinePath(points, 'step')).toMatch(/^M [\d. ]+( H [\d.]+ V [\d.]+){2}$/)
    expect(buildTrendLinePath(points, 'linear')).not.toContain('C')
  })
})

describe('gaps, single points and constant series', () => {
  it('breaks the line at unknown points instead of bridging them', () => {
    const points: Array<TrendPoint | null> = [{ x: 0, y: 5 }, { x: 10, y: 6 }, null, { x: 30, y: 2 }, { x: 40, y: 1 }]
    expect(buildTrendLinePath(points, 'linear')).toBe('M 0 5 L 10 6 M 30 2 L 40 1')
  })

  it('handles a single point and an empty series', () => {
    expect(buildTrendLinePath([{ x: 12, y: 8 }])).toBe('M 12 8')
    expect(buildTrendAreaPath([{ x: 12, y: 8 }], 100)).toBe('')
    expect(buildTrendLinePath([])).toBe('')
    const single = buildTrendSeriesGeometry(normalizeTrendValues([500], 1), { min: 0, max: 500 }, BOX)
    expect(single.points[0]?.x).toBe((BOX.left + BOX.right) / 2)
    expect(single.lastIndex).toBe(0)
  })

  it('draws a constant series as a flat line', () => {
    const geometry = buildTrendSeriesGeometry(normalizeTrendValues([7, 7, 7, 7], 4), { min: 0, max: 10 }, BOX)
    const ys = new Set(geometry.points.map((point) => point?.y))
    expect(ys.size).toBe(1)
    expect(sampleSegments(geometry.line)).toHaveLength(3)
    for (const segment of sampleSegments(geometry.line)) {
      for (const sample of segment.samples) expect(sample.y).toBeCloseTo(segment.from.y, 1)
    }
  })

  it('draws a zero-only period on the baseline', () => {
    const { domain } = buildTrendTicks(computeTrendDomain([normalizeTrendValues([0, 0, 0], 3)]))
    const geometry = buildTrendSeriesGeometry(normalizeTrendValues([0, 0, 0], 3), domain, BOX)
    expect(geometry.points.every((point) => point?.y === BOX.bottom)).toBe(true)
  })

  it('closes the area on the zero line, not on the bottom edge', () => {
    const domain = { min: -100, max: 100 }
    const zeroY = scaleTrendY(0, domain, BOX)
    const geometry = buildTrendSeriesGeometry(normalizeTrendValues([50, -50, 50], 3), domain, BOX, 'linear')
    expect(zeroY).toBe(120)
    expect(geometry.area.endsWith(`L ${BOX.right} ${zeroY} L ${BOX.left} ${zeroY} Z`)).toBe(true)
    expect(geometry.area).not.toContain(` ${BOX.bottom} Z`)
  })

  it('reports the last plotted index, skipping future points', () => {
    const data = normalizeTrendValues([1, 2, 3, 0], 4, ['closed', 'closed', 'open', 'future'])
    expect(buildTrendSeriesGeometry(data, { min: 0, max: 3 }, BOX).lastIndex).toBe(2)
  })
})

describe('labels and hit testing', () => {
  it('always labels the first and last point without exceeding the capacity', () => {
    for (const [count, capacity] of [[24, 6], [31, 8], [365, 7], [12, 12], [7, 3], [53, 2]]) {
      const indexes = pickTrendLabelIndexes(count, capacity)
      expect(indexes.length).toBeLessThanOrEqual(capacity)
      expect(indexes[indexes.length - 1]).toBe(count - 1)
      if (capacity > 1) expect(indexes[0]).toBe(0)
      expect(new Set(indexes).size).toBe(indexes.length)
    }
    // 24 hours, room for 12 labels: the neighbour of the last one gives way to the mandatory 23:00.
    expect(pickTrendLabelIndexes(24, 12)).toEqual([0, 3, 6, 9, 12, 15, 18, 23])
    expect(pickTrendLabelIndexes(0, 5)).toEqual([])
    expect(pickTrendLabelIndexes(4, 10)).toEqual([0, 1, 2, 3])
  })

  it('finds the nearest point and clamps outside the plot', () => {
    expect(nearestTrendIndex(BOX.left - 40, 7, BOX)).toBe(0)
    expect(nearestTrendIndex(BOX.right + 40, 7, BOX)).toBe(6)
    expect(nearestTrendIndex(scaleTrendX(3, 7, BOX) + 10, 7, BOX)).toBe(3)
    expect(nearestTrendIndex(100, 1, BOX)).toBe(0)
    expect(nearestTrendIndex(100, 0, BOX)).toBe(-1)
  })
})

describe('accumulateTrendValues', () => {
  it('accumulates exactly on minor units (no float drift)', () => {
    const cumulative = accumulateTrendValues(Array.from({ length: 10 }, () => 0.1))
    expect(cumulative[9]).toBe(1)
    expect(accumulateTrendValues([35001.8, 0.2, -1000])).toEqual([35001.8, 35002, 34002])
  })

  it('keeps unknown intervals unknown and counts with scale 1', () => {
    expect(accumulateTrendValues([10, null, 5])).toEqual([10, null, 15])
    expect(accumulateTrendValues([2, 3, 0, 1], 1)).toEqual([2, 5, 5, 6])
  })
})

describe('buildTrendTicks with a short stretch across zero', () => {
  it('keeps a small loss on scale without an empty division below zero', () => {
    const { values, domain } = buildTrendTicks({ min: -14850, max: 260000 })
    expect(values[0]).toBe(0)
    expect(domain.min).toBeLessThan(-14850)
    expect(domain.min).toBeGreaterThan(-values[1] * 0.5)
  })

  it('gives a large loss its own ticks', () => {
    const { values } = buildTrendTicks({ min: -150000, max: 260000 })
    expect(values[0]).toBeLessThanOrEqual(-150000)
  })
})
