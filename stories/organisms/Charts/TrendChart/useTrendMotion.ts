import { useEffect, useRef, type RefObject } from 'react'
import { buildTrendAreaPath, buildTrendLinePath } from './geometry'
import {
  alignTrendKeys,
  createTrendTransition,
  easeTrend,
  placeTrend,
  sameTrendDrawing,
  settleTrendDrawing,
  type TrendAffine,
  type TrendDrawing,
  type TrendFrame,
  type TrendFrameSeries,
  type TrendTransition
} from './motion'
import type { TrendPlotBox, TrendPoint } from './types'
import { useIsomorphicLayoutEffect } from './useElementWidth'

/** Durations (ms) by what changed. */
export const TREND_MOTION_MS = { data: 340, series: 220, period: 440, resize: 220 } as const

/** A width change smaller than this follows the container at once (a drag of its border). */
const RESIZE_JUMP = 64

const SVG = 'http://www.w3.org/2000/svg'

export interface TrendSeriesInk {
  color: string
  strokeWidth: number
  dashArray?: string
  /** Index of the point carrying the end marker, or -1. */
  endIndex: number
  /** Bars have no outline to leave behind. */
  bars: boolean
}

/** Everything the DOM writer needs besides the drawing itself. */
export interface TrendMotionScene {
  /** False while the width is the fallback one: that drawing never reached the screen. */
  measured?: boolean
  drawing: TrendDrawing
  box: TrendPlotBox
  width: number
  ink: Record<string, TrendSeriesInk>
  ticks: ReadonlyArray<{ value: number, label: string }>
  labels: ReadonlyArray<{ index: number, text: string }>
}

const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Without layout or media queries (server, test DOM) the final drawing is written at once. */
const canAnimate = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
  typeof window.requestAnimationFrame === 'function' && !document.hidden && !prefersReducedMotion()

const durationOf = (previous: TrendMotionScene, next: TrendMotionScene): number => {
  const before = previous.drawing
  const after = next.drawing
  const sameKeys = before.keys.length === after.keys.length && before.keys.every((key, index) => key === after.keys[index])
  if (!sameKeys || before.unit !== after.unit) return TREND_MOTION_MS.period
  const ids = (drawing: TrendDrawing): string => drawing.series.map((item) => item.id).join('|')
  if (ids(before) !== ids(after)) return TREND_MOTION_MS.series
  const sameValues = after.series.every((item, index) => item.values.every((value, at) => Object.is(value, before.series[index].values[at])))
  if (!sameValues) return TREND_MOTION_MS.data
  const jump = Math.max(Math.abs(previous.width - next.width), Math.abs(previous.box.bottom - next.box.bottom))
  if (previous.width === next.width && jump === 0) return TREND_MOTION_MS.series
  return jump >= RESIZE_JUMP ? TREND_MOTION_MS.resize : 0
}

const set = (element: Element, name: string, value: string | number): void => { element.setAttribute(name, String(value)) }

const create = (parent: Element, tag: string, attributes: Record<string, string | number | undefined>): SVGElement => {
  const element = document.createElementNS(SVG, tag)
  Object.keys(attributes).forEach((name) => {
    const value = attributes[name]
    if (value !== undefined) set(element, name, value)
  })
  parent.appendChild(element)
  return element
}

/** Labels leave during the first half and enter during the second one, so two texts never overlap. */
const leavingOpacity = (progress: number): number => Math.max(0, 1 - progress * 2)
const enteringOpacity = (progress: number): number => Math.max(0, progress * 2 - 1)

interface SeriesNodes {
  group: SVGElement
  lines: SVGElement[]
  areas: SVGElement[]
  bars: SVGElement[]
  end: SVGElement[]
}

type Writer = (progress: number) => TrendFrame

/**
 * Binds a transition to the elements React just rendered. React owns the final attributes; the writer
 * only overrides them while the transition runs and leaves them as React wrote them.
 */
const bindWriter = (
  svg: SVGSVGElement,
  classes: { axisLabel: string, gridline: string },
  previous: TrendMotionScene,
  scene: TrendMotionScene,
  transition: TrendTransition
): Writer => {
  const all = (selector: string): SVGElement[] => Array.from(svg.querySelectorAll<SVGElement>(selector))
  const ghosts = svg.querySelector('[data-motion-ghosts]')
  const ghostAxes = svg.querySelector('[data-motion-ghost-axes]')
  if (ghosts) ghosts.textContent = ''
  if (ghostAxes) ghostAxes.textContent = ''

  const { drawing, box } = scene
  const nodes = new Map<string, SeriesNodes>()
  all('[data-motion-series]').forEach((group) => {
    const id = group.getAttribute('data-motion-series') ?? ''
    const own = (selector: string): SVGElement[] => Array.from(group.querySelectorAll<SVGElement>(selector))
    nodes.set(id, {
      group,
      lines: own('[data-series-id], [data-loss-for]'),
      areas: own('[data-motion-area]'),
      bars: own('[data-motion-bar]'),
      end: own('[data-motion-end]')
    })
  })
  const leaving = new Map<string, SVGElement>()
  const leavingNode = (item: TrendFrameSeries): SVGElement | null => {
    const known = leaving.get(item.id)
    if (known) return known
    const ink = previous.ink[item.id]
    if (!ghosts || !ink || ink.bars) return null
    const node = create(ghosts, 'path', {
      fill: 'none',
      stroke: ink.color,
      'stroke-width': ink.strokeWidth,
      'stroke-dasharray': ink.dashArray,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
    leaving.set(item.id, node)
    return node
  }

  const settled = settleTrendDrawing(drawing)
  const endKeys = new Map(drawing.series.map((item) => [item.id, drawing.keys[scene.ink[item.id]?.endIndex ?? -1]]))
  const above = all('[data-motion-above]')
  const below = all('[data-motion-below]')
  const fades = all('[data-motion-fade]')
  const references = all('[data-motion-reference]')

  // ---- Axes -------------------------------------------------------------------------------
  const { previousX, previousY } = transition
  const tickNodes = all('[data-motion-tick]').map((node) => ({ node, value: Number(node.getAttribute('data-motion-tick')) }))
  const knownTicks = new Set(previous.ticks.map((tick) => tick.value))
  const targetTicks = new Set(scene.ticks.map((tick) => tick.value))
  const goneTicks = ghostAxes === null
    ? []
    : previous.ticks.filter((tick) => previousY === null || !targetTicks.has(tick.value)).map((tick) => {
      const node = create(ghostAxes, 'g', {})
      create(node, 'line', { class: classes.gridline, x1: box.left, x2: box.right, y1: 0, y2: 0 })
      create(node, 'text', { class: classes.axisLabel, 'text-anchor': 'end', x: box.left - 8, y: 4 }).textContent = tick.label
      return { node, value: tick.value }
    })

  const labelNodes = all('[data-motion-label]').map((node) => ({ node, index: Number(node.getAttribute('data-motion-label')) }))
  const previousLabels = new Set(previous.labels.map((label) => previous.drawing.keys[label.index]))
  const targetLabels = new Set(scene.labels.map((label) => drawing.keys[label.index]))
  // Ordinals of the previous labels in the new window; unrelated dates fade in place.
  const shift = previousX === null ? null : alignTrendKeys(previous.drawing.keys, drawing.keys)
  const goneLabels = ghostAxes === null
    ? []
    : previous.labels.filter((label) => previousX === null || !targetLabels.has(previous.drawing.keys[label.index])).map((label) => {
      const related = previousX !== null && shift !== null
      const from = related ? placeTrend(previousX, label.index - shift) : placeTrend(previous.drawing.x, label.index)
      const to = related ? placeTrend(drawing.x, label.index - shift) : from
      const node = create(ghostAxes, 'text', { class: classes.axisLabel, 'text-anchor': 'middle', x: from, y: box.bottom + 18 })
      node.textContent = label.text
      return { node, from, to }
    })

  const writeAxes = (y: TrendAffine, progress: number): void => {
    const inside = (position: number): boolean => position >= box.top - 8 && position <= box.bottom + 8
    tickNodes.forEach(({ node, value }) => {
      const known = previousY !== null && knownTicks.has(value)
      const position = previousY === null ? placeTrend(drawing.y, value) : placeTrend(y, value)
      set(node, 'transform', `translate(0 ${position})`)
      node.style.opacity = String(inside(position) ? (known ? 1 : enteringOpacity(progress)) : 0)
    })
    goneTicks.forEach(({ node, value }) => {
      const position = placeTrend(previousY === null ? previous.drawing.y : y, value)
      set(node, 'transform', `translate(0 ${position})`)
      node.style.opacity = String(inside(position) ? leavingOpacity(progress) : 0)
    })
    labelNodes.forEach(({ node, index }) => {
      const known = previousX !== null && previousLabels.has(drawing.keys[index])
      const to = placeTrend(drawing.x, index)
      const from = previousX === null ? to : placeTrend(previousX, index)
      set(node, 'x', known ? from + (to - from) * progress : to)
      node.style.opacity = String(known ? 1 : enteringOpacity(progress))
    })
    goneLabels.forEach(({ node, from, to }) => {
      const position = from + (to - from) * progress
      set(node, 'x', position)
      node.style.opacity = String(position >= box.left - 12 && position <= box.right + 12 ? leavingOpacity(progress) : 0)
    })
  }

  // ---- Series -----------------------------------------------------------------------------
  const writeSeries = (frame: TrendFrame, zeroY: number, progress: number): void => {
    frame.series.forEach((item) => {
      const target = item.leaving ? undefined : nodes.get(item.id)
      const line = buildTrendLinePath(item.points, item.curve)
      if (!target) {
        const ghost = leavingNode(item)
        if (ghost) {
          set(ghost, 'd', line)
          ghost.style.opacity = String(item.opacity)
        }
        return
      }
      target.group.style.opacity = String(item.opacity)
      target.lines.forEach((node) => { set(node, 'd', line) })
      if (target.areas.length > 0) {
        const area = buildTrendAreaPath(item.points, zeroY, item.curve)
        target.areas.forEach((node) => { set(node, 'd', area) })
      }
      if (target.end.length > 0) {
        const point = endPoint(item, frame)
        target.end.forEach((node) => {
          node.style.opacity = point ? '1' : '0'
          if (!point) return
          set(node, 'cx', point.x)
          set(node, 'cy', point.y)
        })
      }
      target.bars.forEach((node) => {
        // Bars of unrelated dates have no counterpart: they fade in where they belong.
        node.style.opacity = frame.keys === null ? String(enteringOpacity(progress)) : ''
        const index = Number(node.getAttribute('data-motion-bar'))
        // Settled, a point is its ordinal: labels used as keys may repeat.
        const at = frame === settled ? index : frame.keys === null ? -1 : frame.keys.indexOf(drawing.keys[index])
        const point = at >= 0 ? item.points[at] : null
        if (!point) return
        const width = Number(node.getAttribute('width'))
        const flat = item.values !== null && Math.abs(item.values[at] ?? 0) < 1e-6
        set(node, 'x', Number(node.getAttribute('data-motion-bar-offset')) + point.x - width / 2)
        set(node, 'y', Math.min(point.y, zeroY))
        set(node, 'height', flat ? 0 : Math.max(Math.abs(point.y - zeroY), 1))
      })
    })
  }

  const endPoint = (item: TrendFrameSeries, frame: TrendFrame): TrendPoint | null => {
    if (frame === settled) return item.points[scene.ink[item.id]?.endIndex ?? -1] ?? null
    if (frame.keys === null) {
      for (let index = item.points.length - 1; index >= 0; index -= 1) if (item.points[index]) return item.points[index]
      return null
    }
    const key = endKeys.get(item.id)
    const index = key === undefined ? -1 : frame.keys.indexOf(key)
    return index >= 0 ? item.points[index] : null
  }

  return (progress) => {
    const done = progress >= 1
    const frame = done ? settled : transition.at(progress)
    const zeroY = placeTrend(frame.y, 0)
    above.forEach((node) => { set(node, 'height', Math.max(zeroY - box.top + 8, 0)) })
    below.forEach((node) => {
      set(node, 'y', zeroY)
      set(node, 'height', Math.max(box.bottom - zeroY + 8, 0))
    })
    references.forEach((node) => {
      set(node, 'transform', `translate(0 ${placeTrend(frame.y, Number(node.getAttribute('data-motion-reference')))})`)
    })
    fades.forEach((node) => { node.style.opacity = done ? '' : String(enteringOpacity(progress)) })
    writeSeries(frame, zeroY, progress)
    writeAxes(frame.y, progress)
    if (done) {
      nodes.forEach((node) => {
        node.group.style.opacity = ''
        node.end.forEach((element) => { element.style.opacity = '' })
      })
      tickNodes.forEach(({ node }) => { node.style.opacity = '' })
      labelNodes.forEach(({ node }) => { node.style.opacity = '' })
      if (ghosts) ghosts.textContent = ''
      if (ghostAxes) ghostAxes.textContent = ''
    }
    return frame
  }
}

/**
 * Moves the chart from what is on screen to its new drawing, without React renders per frame.
 *
 * A change that arrives half way starts from the visible frame and replaces the running transition:
 * there is never a queue. Reduced motion, a hidden tab or a chart out of view jump to the end.
 *
 * @param svgRef - The chart SVG, rendered by React with its final attributes.
 * @param scene - Final drawing and its ink.
 * @param classes - Class names for the axis texts that fade out.
 * @param classes.axisLabel - Axis text.
 * @param classes.gridline - Grid line.
 */
export const useTrendMotion = (
  svgRef: RefObject<SVGSVGElement | null>,
  scene: TrendMotionScene | null,
  classes: { axisLabel: string, gridline: string }
): void => {
  const state = useRef<{ scene: TrendMotionScene, ink: TrendMotionScene['ink'], frame: TrendFrame, handle: number | null, finish: (() => void) | null } | null>(null)
  const inView = useRef(true)

  useIsomorphicLayoutEffect(() => {
    const svg = svgRef.current
    if (!scene || !svg) {
      if (state.current?.handle != null) window.cancelAnimationFrame(state.current.handle)
      state.current = null
      return
    }
    const current = state.current
    if (!current) {
      state.current = { scene, ink: scene.ink, frame: settleTrendDrawing(scene.drawing), handle: null, finish: null }
      return
    }
    const still = sameTrendDrawing(current.scene.drawing, scene.drawing)
    // Same ink: keep the running transition (or the rest) as it is.
    if (still && (current.handle !== null || current.finish === null)) {
      current.scene = scene
      return
    }

    if (current.handle !== null) window.cancelAnimationFrame(current.handle)
    const transition = createTrendTransition(current.frame, scene.drawing)
    // Series still fading out from an earlier change keep their ink.
    const ink = { ...current.ink, ...current.scene.ink }
    const write = bindWriter(svg, classes, { ...current.scene, ink }, scene, transition)
    const duration = still ? TREND_MOTION_MS.series : durationOf(current.scene, scene)
    const running = { scene, ink, frame: current.frame, handle: null as number | null, finish: null as (() => void) | null }
    state.current = running
    const settle = (): void => {
      if (running.handle !== null) window.cancelAnimationFrame(running.handle)
      running.frame = write(1)
      running.handle = null
      running.finish = null
      svg.removeAttribute('data-moving')
    }
    const neverSeen = current.scene.measured === false && scene.measured === true
    if (duration === 0 || neverSeen || !inView.current || !canAnimate()) {
      settle()
      return
    }

    running.finish = settle
    svg.setAttribute('data-moving', transition.kind)
    let start: number | null = null
    const step = (now: number): void => {
      if (start === null) start = now
      const progress = (now - start) / duration
      if (progress >= 1) {
        settle()
        return
      }
      running.frame = write(easeTrend(progress))
      running.handle = window.requestAnimationFrame(step)
    }
    // Before paint: the user never sees the new drawing first and then a jump back.
    running.frame = write(0)
    running.handle = window.requestAnimationFrame(step)
  }, [scene, svgRef, classes])

  useEffect(() => {
    const onVisibility = (): void => { if (document.hidden) state.current?.finish?.() }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      const current = state.current
      if (current?.handle != null) window.cancelAnimationFrame(current.handle)
      // `finish` stays set: if React runs the effects again (Strict Mode) the transition restarts from its frame.
      if (current) current.handle = null
    }
  }, [])

  const mounted = scene !== null
  useEffect(() => {
    const svg = svgRef.current
    if (!mounted || !svg || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => {
      inView.current = entries[entries.length - 1].isIntersecting
      if (!inView.current) state.current?.finish?.()
    })
    observer.observe(svg)
    return () => { observer.disconnect(); inView.current = true }
  }, [svgRef, mounted])
}
