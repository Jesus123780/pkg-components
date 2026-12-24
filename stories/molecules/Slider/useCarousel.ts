import React from 'react'
import { nearestSnap, releaseSnap, snapPoints } from './helpers'

/** Desplazamiento (px) a partir del cual presionar con el mouse deja de ser un clic. */
const DRAG_THRESHOLD = 5
/** Sin eventos de scroll durante este tiempo (ms), el movimiento se da por terminado. */
const SETTLE_MS = 120

interface CarouselState {
  /** Alguna diapositiva queda fuera de la vista. */
  overflow: boolean
  /** Parada actual. */
  active: number
  /** Total de paradas. */
  stops: number
}

interface Drag {
  pointerId: number
  startX: number
  startScroll: number
  startTime: number
  moved: boolean
}

interface UseCarousel extends CarouselState {
  viewportRef: React.RefObject<HTMLDivElement | null>
  dragging: boolean
  goTo: (index: number) => void
  step: (direction: 1 | -1) => void
  viewportProps: React.HTMLAttributes<HTMLDivElement>
}

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)')?.matches

const readSnaps = (viewport: HTMLElement): number[] => {
  const slides = Array.from(viewport.children) as HTMLElement[]
  const origin = slides[0]?.offsetLeft ?? 0
  return snapPoints(slides.map(slide => slide.offsetLeft - origin), viewport.scrollWidth - viewport.clientWidth)
}

/**
 * Carrusel sobre el scroll nativo: el navegador resuelve táctil, trackpad, inercia y foco. Aquí solo
 * se añade el arrastre con mouse, el paso por flechas y el estado de los controles.
 *
 * @param layoutKey cambia cuando cambian las diapositivas o su distribución, para volver a medir.
 */
export const useCarousel = (layoutKey: string): UseCarousel => {
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<Drag | null>(null)
  const suppressClick = React.useRef(false)
  /** Parada de destino mientras dura una animación: varios clics seguidos avanzan varias paradas. */
  const target = React.useRef<number | null>(null)
  const settleTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [dragging, setDragging] = React.useState(false)
  const [state, setState] = React.useState<CarouselState>({ overflow: false, active: 0, stops: 1 })

  const measure = React.useCallback((): void => {
    const viewport = viewportRef.current
    if (viewport === null) return
    const points = readSnaps(viewport)
    const next = {
      overflow: points.length > 1,
      active: nearestSnap(points, viewport.scrollLeft),
      stops: points.length
    }
    setState(current =>
      current.overflow === next.overflow && current.active === next.active && current.stops === next.stops
        ? current
        : next)
  }, [])

  const scheduleSettle = React.useCallback((): void => {
    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      if (drag.current?.moved === true) return
      target.current = null
      setDragging(false)
      measure()
    }, SETTLE_MS)
  }, [measure])

  React.useEffect(() => () => { clearTimeout(settleTimer.current) }, [])

  React.useEffect(() => {
    const viewport = viewportRef.current
    if (viewport === null) return
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => { measure() })
    observer.observe(viewport)
    Array.from(viewport.children).forEach(slide => { observer.observe(slide) })
    return () => { observer.disconnect() }
  }, [layoutKey, measure])

  const goTo = React.useCallback((index: number): void => {
    const viewport = viewportRef.current
    if (viewport === null) return
    const points = readSnaps(viewport)
    const next = Math.min(Math.max(index, 0), points.length - 1)
    target.current = next
    viewport.scrollTo({ left: points[next], behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    scheduleSettle()
  }, [scheduleSettle])

  const step = React.useCallback((direction: 1 | -1): void => {
    const viewport = viewportRef.current
    if (viewport === null) return
    goTo((target.current ?? nearestSnap(readSnaps(viewport), viewport.scrollLeft)) + direction)
  }, [goTo])

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>): void => {
    const current = drag.current
    const viewport = viewportRef.current
    if (current === null || viewport === null || event.pointerId !== current.pointerId) return
    drag.current = null
    if (!current.moved) return
    // El clic llega justo después de pointerup; más tarde ya es otra interacción.
    setTimeout(() => { suppressClick.current = false }, 0)
    goTo(releaseSnap(
      readSnaps(viewport),
      viewport.scrollLeft,
      viewport.scrollLeft - current.startScroll,
      event.timeStamp - current.startTime
    ))
  }

  const viewportProps: React.HTMLAttributes<HTMLDivElement> = {
    onScroll: () => {
      measure()
      scheduleSettle()
    },
    onPointerDown: event => {
      // Táctil y lápiz usan el scroll nativo.
      if (event.pointerType !== 'mouse' || event.button !== 0 || !state.overflow) return
      suppressClick.current = false
      drag.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScroll: event.currentTarget.scrollLeft,
        startTime: event.timeStamp,
        moved: false
      }
    },
    onPointerMove: event => {
      const current = drag.current
      if (current === null || event.pointerId !== current.pointerId) return
      const distance = event.clientX - current.startX
      if (!current.moved) {
        // El botón se soltó fuera del carrusel antes de iniciar el arrastre.
        if (event.buttons === 0) { drag.current = null; return }
        if (Math.abs(distance) < DRAG_THRESHOLD) return
        current.moved = true
        suppressClick.current = true
        target.current = null
        event.currentTarget.setPointerCapture?.(event.pointerId)
        setDragging(true)
      }
      event.currentTarget.scrollLeft = current.startScroll - distance
    },
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag,
    // Sin esto el navegador inicia su propio arrastre de imágenes y enlaces.
    onDragStart: event => { event.preventDefault() },
    onClickCapture: event => {
      if (!suppressClick.current) return
      suppressClick.current = false
      event.preventDefault()
      event.stopPropagation()
    }
  }

  return { ...state, viewportRef, dragging, goTo, step, viewportProps }
}
