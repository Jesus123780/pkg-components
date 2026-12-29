import React, { StrictMode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { createTrendInspection } from '../inspection'
import { TrendChart } from '../TrendChart'
import type { TrendChartProps } from '../types'

const frames = new Map<number, FrameRequestCallback>()
let nextFrame = 0
let clock = 0
let reduced = false

const tick = (ms: number): void => {
  clock += ms
  const pending = Array.from(frames.values())
  frames.clear()
  act(() => { pending.forEach((callback) => { callback(clock) }) })
}
const finish = (): void => { for (let step = 0; step < 60 && frames.size > 0; step += 1) tick(16) }

const originals = { raf: window.requestAnimationFrame, caf: window.cancelAnimationFrame, media: window.matchMedia }

beforeEach(() => {
  frames.clear()
  clock = 0
  reduced = false
  window.requestAnimationFrame = (callback) => { nextFrame += 1; frames.set(nextFrame, callback); return nextFrame }
  window.cancelAnimationFrame = (handle) => { frames.delete(handle) }
  window.matchMedia = ((query: string) => ({ matches: reduced && query.includes('reduce'), addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
})
afterAll(() => {
  window.requestAnimationFrame = originals.raf
  window.cancelAnimationFrame = originals.caf
  window.matchMedia = originals.media
})

const keys = (from: number, count: number): string[] => Array.from({ length: count }, (_, index) => `day:${from + index}`)
const chart = (from: number, values: Array<number | null>, extra: Partial<TrendChartProps> = {}): React.ReactElement => (
  <TrendChart
    labels={values.map((_, index) => `${from + index}`)}
    pointKeys={keys(from, values.length)}
    series={[{ id: 'net', label: 'Ventas', values, unit: 'money' }]}
    {...extra}
  />
)
const line = (container: HTMLElement): SVGPathElement => {
  const path = container.querySelector<SVGPathElement>('path[data-series-id="net"]')
  if (path == null) throw new Error('Missing net series path')
  return path
}
const d = (container: HTMLElement): string => line(container).getAttribute('d') ?? ''
const numbersIn = (path: string): number[] => (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
const finalOf = (element: React.ReactElement): string => {
  const { container, unmount } = render(element)
  const path = d(container)
  unmount()
  return path
}

describe('TrendChart motion', () => {
  it('starts from the visible drawing, keeps the same element and lands on the exact target', () => {
    const target = finalOf(chart(1, [90, 10, 40, 70]))
    const { container, rerender } = render(chart(1, [10, 50, 20, 30]))
    const before = d(container)
    const node = line(container)
    expect(frames.size).toBe(0)

    rerender(chart(1, [90, 10, 40, 70]))
    expect(d(container)).toBe(before)
    expect(line(container)).toBe(node)
    tick(16); tick(100)
    expect(d(container)).not.toBe(before)
    expect(d(container)).not.toBe(target)
    finish()
    expect(d(container)).toBe(target)
    expect(container.querySelector('[data-moving]')).toBeNull()
  })

  it('goes from the current position to the last of several quick changes, with one loop', () => {
    const target = finalOf(chart(9, [5, 80, 15, 60, 20]))
    const { container, rerender } = render(chart(1, [10, 50, 20, 30]))
    const changes: Array<[number, number[]]> = [[1, [60, 0, 5, 9]], [3, [7, 8, 9, 10, 11]], [40, [1, 2]], [2, [30, 20, 10]], [9, [5, 80, 15, 60, 20]]]
    changes.forEach(([from, values]) => {
      const shown = d(container)
      rerender(chart(from, values))
      expect(d(container)).not.toContain('NaN')
      expect(shown).not.toBe('')
      expect(frames.size).toBe(1)
      tick(16); tick(40)
    })
    finish()
    expect(d(container)).toBe(target)
    expect(frames.size).toBe(0)
    expect(container.querySelector('[data-motion-ghosts]')).toBeEmptyDOMElement()
    expect(container.querySelector('[data-motion-ghost-axes]')).toBeEmptyDOMElement()
  })

  it('continues from the visible line when a change interrupts another one', () => {
    const { container, rerender } = render(chart(1, [10, 50, 20, 30]))
    rerender(chart(1, [9000, 10, 4000, 70]))
    tick(16); tick(100)
    const shown = numbersIn(d(container))
    rerender(chart(1, [5, 5, 80, 1]))
    numbersIn(d(container)).forEach((value, index) => { expect(value).toBeCloseTo(shown[index], 1) })
  })

  it('ends at once when the tab is hidden', () => {
    const target = finalOf(chart(1, [90, 10, 40]))
    const { container, rerender } = render(chart(1, [10, 50, 20]))
    rerender(chart(1, [90, 10, 40]))
    tick(16); tick(60)
    const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    hidden.mockRestore()
    expect(frames.size).toBe(0)
    expect(d(container)).toBe(target)
  })

  it('ends at once when the chart leaves the view', () => {
    let notify: IntersectionObserverCallback = () => {}
    const original = window.IntersectionObserver
    const observer: typeof IntersectionObserver = class { constructor (callback: IntersectionObserverCallback) { notify = callback } observe (): void {} disconnect (): void {} } as unknown as typeof IntersectionObserver
    window.IntersectionObserver = observer
    try {
      const target = finalOf(chart(1, [90, 10, 40]))
      const { container, rerender } = render(chart(1, [10, 50, 20]))
      rerender(chart(1, [90, 10, 40]))
      tick(16); tick(60)
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      act(() => { notify([{ isIntersecting: false }] as unknown as IntersectionObserverEntry[], {} as IntersectionObserver) })
      expect(frames.size).toBe(0)
      expect(d(container)).toBe(target)
    } finally { window.IntersectionObserver = original }
  })

  it('puts bars and the end mark in place when labels repeat and no keys are given', () => {
    const bars = (values: number[]): React.ReactElement => (
      <TrendChart labels={['lun', 'mar', 'lun']} series={[{ id: 'net', label: 'Ventas', values, unit: 'money', kind: 'bar' }]} />
    )
    const xs = (root: HTMLElement): Array<string | null> => Array.from(root.querySelectorAll('[data-motion-bar]')).map((node) => node.getAttribute('x'))
    const { container, rerender } = render(bars([10, 20, 30]))
    const before = xs(container)
    rerender(bars([30, 20, 10]))
    finish()
    expect(xs(container).map(Number)).toEqual(before.map(Number))
  })

  it('does not move when a host re-render brings equal data', () => {
    const { rerender } = render(chart(1, [10, 50, 20]))
    rerender(chart(1, [10, 50, 20]))
    expect(frames.size).toBe(0)
  })

  it('jumps to the end with reduced motion', () => {
    reduced = true
    const target = finalOf(chart(1, [90, 10, 40]))
    const { container, rerender } = render(chart(1, [10, 50, 20]))
    rerender(chart(1, [90, 10, 40]))
    expect(frames.size).toBe(0)
    expect(d(container)).toBe(target)
  })

  it('stops its loop when it unmounts half way', () => {
    const { rerender, unmount } = render(chart(1, [10, 50, 20]))
    rerender(chart(1, [90, 10, 40]))
    tick(16)
    expect(frames.size).toBe(1)
    unmount()
    expect(frames.size).toBe(0)
  })

  it('lands on the target in Strict Mode too', () => {
    const target = finalOf(chart(1, [90, 10, 40]))
    const { container, rerender } = render(<StrictMode>{chart(1, [10, 50, 20])}</StrictMode>)
    rerender(<StrictMode>{chart(1, [90, 10, 40])}</StrictMode>)
    finish()
    expect(d(container)).toBe(target)
  })

  it('shows the original figures during the transition, never intermediate ones', () => {
    const { container, rerender } = render(chart(1, [100, 500, 200]))
    rerender(chart(1, [900, 100, 400]))
    tick(16); tick(60)
    fireEvent.keyDown(screen.getByRole('group'), { key: 'Home' })
    expect(container.querySelector('[role="presentation"]')).toHaveTextContent(/900/)
  })
})

describe('TrendChart inspection', () => {
  it('pins with Enter, keeps the pin on new figures of the same period and releases it on another period', () => {
    const { rerender } = render(chart(1, [10, 50, 20]))
    const group = screen.getByRole('group')
    fireEvent.keyDown(group, { key: 'Home' })
    fireEvent.keyDown(group, { key: 'Enter' })
    expect(screen.getByText(/Punto fijado/)).toBeInTheDocument()
    rerender(chart(1, [10, 50, 30]))
    expect(screen.getByText(/Punto fijado/)).toBeInTheDocument()
    rerender(chart(30, [10, 50, 30]))
    expect(screen.queryByText(/Punto fijado/)).not.toBeInTheDocument()
  })

  it('synchronizes the crosshair of charts that share an inspection', () => {
    const inspection = createTrendInspection()
    const { container } = render(
      <>
        {chart(1, [10, 50, 20], { inspection })}
        {chart(1, [1, 2, 3], { inspection, showTooltip: false })}
      </>
    )
    act(() => { inspection.set({ index: 1 }) })
    expect(container.querySelectorAll('line.activeLine')).toHaveLength(2)
    expect(container.querySelectorAll('[role="presentation"]')).toHaveLength(1)
  })

  it('does not render the drawing again while points are inspected', () => {
    const formatAxisValue = jest.fn((value: number) => String(value))
    render(chart(1, [10, 50, 20], { formatAxisValue }))
    const calls = formatAxisValue.mock.calls.length
    const group = screen.getByRole('group')
    for (let step = 0; step < 20; step += 1) fireEvent.keyDown(group, { key: step % 2 === 0 ? 'ArrowLeft' : 'ArrowRight' })
    expect(formatAxisValue).toHaveBeenCalledTimes(calls)
  })

  it('draws a reference line only on its own unit', () => {
    const { container, rerender } = render(chart(1, [10, 50, 20], { referenceLines: [{ id: 'avg', label: 'Promedio', value: 30, unit: 'money' }] }))
    expect(container.querySelectorAll('[data-motion-reference]')).toHaveLength(1)
    rerender(chart(1, [10, 50, 20], { referenceLines: [{ id: 'avg', label: 'Promedio', value: 30, unit: 'count' }] }))
    expect(container.querySelectorAll('[data-motion-reference]')).toHaveLength(0)
  })
})
