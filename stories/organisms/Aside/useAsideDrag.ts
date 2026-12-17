'use client'

import type React from 'react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** Distancia mínima (px) para que un arrastre cambie el estado. */
export const DRAG_TOGGLE_THRESHOLD = 48
/** Por debajo (y sin haber pasado de ahí durante el gesto), es un clic (alterna el panel). */
const CLICK_SLOP = 4
/** Desplazamiento visual máximo mientras se arrastra el asa. */
const MAX_PREVIEW = 120
/** Deslizar rápido cierra el cajón solo si además recorrió al menos esto (px). */
const SWIPE_MIN_DISTANCE = 40

/**
 * Decide el estado final de un arrastre horizontal del asa del menú.
 * @param expanded - Estado al empezar.
 * @param dx - Desplazamiento horizontal final (px, + derecha).
 * @param travel - Mayor |dx| alcanzado durante el gesto; si superó el margen de clic, volver al origen no alterna.
 * @returns `toggle` si debe cambiar, `click` si fue un clic, `none` si vuelve a su sitio.
 */
export const resolvePanelDrag = (expanded: boolean, dx: number, travel = Math.abs(dx)): 'toggle' | 'click' | 'none' => {
  if (Math.abs(dx) <= CLICK_SLOP) return Math.max(travel, Math.abs(dx)) <= CLICK_SLOP ? 'click' : 'none'
  if (expanded && dx <= -DRAG_TOGGLE_THRESHOLD) return 'toggle'
  if (!expanded && dx >= DRAG_TOGGLE_THRESHOLD) return 'toggle'
  return 'none'
}

/** Anchos del menú (px): `min` contraído (solo rail), `max` expandido, `start` el actual. */
export interface PanelDragBounds { start: number, min: number, max: number }

interface PanelDragOptions {
  expanded: boolean
  onToggle: () => void
  /** Se lee al empezar el gesto. Sin él no hay ancho en vivo (solo `offset`). */
  measure?: () => PanelDragBounds | null
  /**
   * Ancho en vivo para que el consumidor ajuste su layout (columna del grid,
   * header, páginas) sin re-render; `null` al terminar, ya aplicado el estado final.
   */
  onWidthPreview?: (width: number | null) => void
}

/** Si el consumidor no aplica el toggle, la vista previa se libera igual. */
const RELEASE_FALLBACK_MS = 400

/**
 * Asa en el borde del menú (escritorio): arrastrar a la izquierda lo contrae,
 * a la derecha lo expande; un clic lo alterna. `offset` es la vista previa
 * acotada en la dirección válida.
 */
export const usePanelDrag = ({ expanded, onToggle, measure, onWidthPreview }: PanelDragOptions) => {
  const start = useRef<{ x: number, id: number, travel: number, bounds: PanelDragBounds | null } | null>(null)
  const [offset, setOffset] = useState(0)
  const [width, setWidth] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const previewRef = useRef(onWidthPreview)
  previewRef.current = onWidthPreview
  const pendingRelease = useRef<number | null>(null)
  const previewing = useRef(false)

  const releasePreview = useCallback((): void => {
    if (pendingRelease.current != null) window.clearTimeout(pendingRelease.current)
    pendingRelease.current = null
    if (!previewing.current) return
    previewing.current = false
    previewRef.current?.(null)
  }, [])

  // El estado final ya está en el DOM (mismo commit que el toggle): soltar la vista previa
  // antes de pintar, para que el layout anime desde el ancho en vivo hasta el definitivo.
  useLayoutEffect(() => { if (pendingRelease.current != null) releasePreview() }, [expanded, releasePreview])
  useLayoutEffect(() => () => { releasePreview() }, [releasePreview])

  const clamp = useCallback((dx: number): number =>
    expanded ? Math.max(-MAX_PREVIEW, Math.min(0, dx)) : Math.min(MAX_PREVIEW, Math.max(0, dx)), [expanded])

  const end = (event: React.PointerEvent<HTMLElement>, cancelled: boolean): void => {
    const origin = start.current
    if (origin == null || origin.id !== event.pointerId) return
    start.current = null
    setDragging(false)
    setOffset(0)
    setWidth(null)
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    const result = cancelled ? 'none' : resolvePanelDrag(expanded, event.clientX - origin.x, origin.travel)
    if (result === 'none') { releasePreview(); return }
    if (previewing.current) {
      if (pendingRelease.current != null) window.clearTimeout(pendingRelease.current)
      pendingRelease.current = window.setTimeout(releasePreview, RELEASE_FALLBACK_MS)
    }
    onToggle()
  }

  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLElement>): void => {
      if (event.button !== 0) return
      // Sin esto el navegador selecciona texto o arrastra el enlace de debajo.
      event.preventDefault()
      start.current = { x: event.clientX, id: event.pointerId, travel: 0, bounds: measure?.() ?? null }
      event.currentTarget.setPointerCapture?.(event.pointerId)
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>): void => {
      const origin = start.current
      if (origin == null || origin.id !== event.pointerId) return
      // Sin botón pulsado (captura perdida: alt-tab, soltar fuera): se cancela sin alternar.
      if (event.buttons === 0) { end(event, true); return }
      const dx = event.clientX - origin.x
      origin.travel = Math.max(origin.travel, Math.abs(dx))
      if (Math.abs(dx) > CLICK_SLOP) setDragging(true)
      setOffset(clamp(dx))
      const bounds = origin.bounds
      if (bounds != null && origin.travel > CLICK_SLOP) {
        const next = Math.round(Math.min(bounds.max, Math.max(bounds.min, bounds.start + dx)))
        setWidth(next)
        previewing.current = true
        previewRef.current?.(next)
      }
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>): void => { end(event, false) },
    onPointerCancel: (event: React.PointerEvent<HTMLElement>): void => { end(event, true) },
    // Tras pointerup `start` ya es null: solo cancela si la captura se pierde a mitad del gesto.
    // lostpointercapture burbujea: la de un hijo (captura implícita táctil) no es la del asa.
    onLostPointerCapture: (event: React.PointerEvent<HTMLElement>): void => {
      if (event.target !== event.currentTarget) return
      end(event, true)
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>): void => {
      if ((event.key === 'ArrowLeft' && expanded) || (event.key === 'ArrowRight' && !expanded)) {
        event.preventDefault()
        onToggle()
      }
    }
  }

  return { offset, width, dragging, handlers }
}

/** Duración (ms) del asentamiento: igual a `--aside-duration` y a la transición de columna del consumidor. */
export const PANEL_SETTLE_MS = 320

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Tras soltar el asa o alternar el menú, el layout del consumidor anima la columna hasta
 * su ancho final. Durante ese tramo devuelve `true`: el panel sigue pintado expandido y
 * anclado al borde, para que entre o salga deslizándose en vez de aparecer o desaparecer
 * de golpe. Con `prefers-reduced-motion` no hay asentamiento.
 * @param collapsed - Estado real del menú.
 * @param live - Hay un ancho en vivo (se está arrastrando el asa).
 * @param duration - Duración del asentamiento (ms).
 * @returns `true` mientras el panel se asienta.
 */
export const usePanelSettle = (collapsed: boolean, live: boolean, duration = PANEL_SETTLE_MS): boolean => {
  const [seen, setSeen] = useState({ collapsed, live })
  const [run, setRun] = useState(0)
  const [done, setDone] = useState(0)

  // Estado derivado en el render: el asentamiento empieza en el mismo commit que el cambio,
  // sin un fotograma intermedio con el panel ya oculto.
  if (seen.collapsed !== collapsed || seen.live !== live) {
    const released = seen.live && !live
    setSeen({ collapsed, live })
    if ((seen.collapsed !== collapsed || released) && duration > 0 && !prefersReducedMotion()) setRun(run + 1)
  }

  useEffect(() => {
    if (run === done) return
    const timer = window.setTimeout(() => { setDone(run) }, duration)
    return () => { window.clearTimeout(timer) }
  }, [run, done, duration])

  return run !== done
}

interface SwipeOptions {
  enabled: boolean
  onClose: () => void
}

/**
 * Deslizar el cajón (tablet/móvil) hacia la izquierda para cerrarlo. Solo toma
 * gestos horizontales: el desplazamiento vertical sigue siendo del navegador
 * (`touch-action: pan-y`). Tras un arrastre se anula el clic que lo termina.
 */
export const useSwipeToClose = ({ enabled, onClose }: SwipeOptions) => {
  const gesture = useRef<{ x: number, y: number, t: number, id: number, horizontal: boolean | null } | null>(null)
  const suppressClick = useRef(false)
  const [offset, setOffset] = useState(0)

  const reset = (): void => {
    gesture.current = null
    setOffset(0)
  }

  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLElement>): void => {
      if (!enabled || (event.pointerType === 'mouse' && event.button !== 0)) return
      suppressClick.current = false
      gesture.current = { x: event.clientX, y: event.clientY, t: event.timeStamp, id: event.pointerId, horizontal: null }
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>): void => {
      const g = gesture.current
      if (g == null || g.id !== event.pointerId) return
      if (event.buttons === 0) { reset(); return }
      const dx = event.clientX - g.x
      const dy = event.clientY - g.y
      if (g.horizontal == null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
        g.horizontal = Math.abs(dx) > Math.abs(dy)
        if (!g.horizontal) { gesture.current = null; return }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      }
      suppressClick.current = true
      setOffset(Math.min(0, dx))
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>): void => {
      const g = gesture.current
      if (g == null || g.id !== event.pointerId) return
      const dx = event.clientX - g.x
      const velocity = dx / Math.max(1, event.timeStamp - g.t)
      const width = event.currentTarget.getBoundingClientRect().width || 320
      const close = g.horizontal === true && (dx < -width * 0.3 || (velocity < -0.5 && dx < -SWIPE_MIN_DISTANCE))
      reset()
      if (close) onClose()
    },
    onPointerCancel: (): void => { reset() },
    // En táctil el enlace tocado tiene la captura implícita; al pasarla al cajón (primer move
    // horizontal) el hijo recibe lostpointercapture, que burbujea hasta aquí: se ignora.
    onLostPointerCapture: (event: React.PointerEvent<HTMLElement>): void => {
      const g = gesture.current
      if (g == null || g.id !== event.pointerId || event.target !== event.currentTarget) return
      reset()
    },
    onClickCapture: (event: React.MouseEvent<HTMLElement>): void => {
      // detail 0 = clic de teclado o programático: no viene de este gesto (todo gesto
      // de puntero pasa antes por pointerdown, que limpia la marca).
      if (!suppressClick.current || event.detail === 0) return
      suppressClick.current = false
      event.preventDefault()
      event.stopPropagation()
    }
  }

  return { offset, dragging: offset !== 0, handlers }
}
