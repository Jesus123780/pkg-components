import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { nearestTrendIndex } from './geometry'
import type { TrendInspection } from './inspection'
import type { TrendPlotBox } from './types'

/** Movement (px) under which a press is a click and not a drag. */
const CLICK_SLOP = 8

interface TrendPointerOptions {
  inspection: TrendInspection
  /** Identity of the dates on screen. */
  domain: string
  count: number
  box: TrendPlotBox
  /** Point announced first when the keyboard enters the chart. */
  startIndex: number
  /** Label of the action of a point, or null when it opens nothing. */
  actionOf: (index: number | null) => string | null
  onPointSelect?: (index: number) => void
  onRangeSelect?: (from: number, to: number) => void
}

/** Mouse, touch and keyboard inspection. Everything goes to the shared inspection, never to React state. */
export const useTrendPointer = ({
  inspection, domain, count, box, startIndex, actionOf, onPointSelect, onRangeSelect
}: TrendPointerOptions) => {
  const pressed = useRef<{ index: number, x: number, y: number } | null>(null)
  // Touch inspects on the first tap and opens on a second tap of the same point; a mouse click opens.
  const tapped = useRef<number | null>(null)
  // Other dates arrived half way: the press belonged to the previous ones.
  useEffect(() => { pressed.current = null }, [domain])

  const indexOf = (event: PointerEvent<SVGRectElement>): number => {
    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect()
    return bounds == null ? -1 : nearestTrendIndex(event.clientX - bounds.left, count, box)
  }

  const togglePin = (index: number): void => {
    const { index: current, pinned } = inspection.get()
    inspection.set({ index, pinned: !(pinned && current === index) })
  }

  const onPointerMove = (event: PointerEvent<SVGRectElement>): void => {
    const index = indexOf(event)
    if (index < 0) return
    // The release happened elsewhere (context menu, another window).
    if (event.pointerType === 'mouse' && event.buttons === 0) pressed.current = null
    const start = pressed.current
    if (onRangeSelect && start && event.pointerType === 'mouse' && Math.abs(event.clientX - start.x) > CLICK_SLOP) {
      inspection.set({ range: { from: start.index, to: index }, pinned: false, index: null, announce: false })
      return
    }
    if (!inspection.get().pinned) inspection.set({ index, announce: false })
  }

  const onPointerDown = (event: PointerEvent<SVGRectElement>): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const index = indexOf(event)
    if (index < 0) return
    const { index: current, pinned } = inspection.get()
    pressed.current = { index, x: event.clientX, y: event.clientY }
    tapped.current = event.pointerType !== 'mouse' && index === current ? index : null
    if (onRangeSelect && event.pointerType === 'mouse') event.currentTarget.setPointerCapture?.(event.pointerId)
    if (!pinned) inspection.set({ index, announce: false })
  }

  const onPointerUp = (event: PointerEvent<SVGRectElement>): void => {
    const start = pressed.current
    pressed.current = null
    const index = indexOf(event)
    const { range } = inspection.get()
    if (range !== null) {
      inspection.set({ range: null, index: index >= 0 ? index : null })
      const from = Math.min(range.from, range.to)
      const to = Math.max(range.from, range.to)
      if (from < to) onRangeSelect?.(from, to)
      return
    }
    if (start === null || index < 0 || index !== start.index) return
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > CLICK_SLOP) return
    if (actionOf(index) === null) togglePin(index)
    else if (event.pointerType === 'mouse' || tapped.current === index) onPointSelect?.(index)
  }

  /** The gesture became a scroll, or the browser took it: nothing stays half selected. */
  const onPointerCancel = (): void => {
    pressed.current = null
    inspection.set(inspection.get().pinned ? { range: null } : { range: null, index: null })
  }

  const onPointerLeave = (event: PointerEvent<SVGRectElement>): void => {
    const { pinned, range } = inspection.get()
    if (event.pointerType === 'mouse' && !pinned && range === null) inspection.set({ index: null })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const { index, pinned, range } = inspection.get()
    const moveTo = (next: number): void => {
      event.preventDefault()
      if (count > 0) inspection.set({ index: Math.min(count - 1, Math.max(0, next)), announce: true })
    }
    const start = Math.max(startIndex, 0)
    switch (event.key) {
      case 'ArrowRight': moveTo(index === null ? start : index + 1); break
      case 'ArrowLeft': moveTo(index === null ? start : index - 1); break
      case 'Home': moveTo(0); break
      case 'End': moveTo(count - 1); break
      case 'Escape':
        // Releasing a point is not closing the dialog that contains the chart.
        if (pinned || index !== null || range !== null) event.stopPropagation()
        pressed.current = null
        inspection.reset()
        break
      case ' ':
      case 'Enter':
        if (index === null) break
        if (actionOf(index) === null) {
          event.preventDefault()
          togglePin(index)
        } else if (event.key === 'Enter') {
          event.preventDefault()
          onPointSelect?.(index)
        }
        break
      default:
        break
    }
  }

  return { onKeyDown, onPointerCancel, onPointerDown, onPointerLeave, onPointerMove, onPointerUp }
}
