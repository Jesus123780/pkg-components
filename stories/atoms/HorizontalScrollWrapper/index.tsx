'use client'
import React, { memo, useEffect, useRef, type CSSProperties } from 'react'
import styles from './styles.module.css'

interface HorizontalScrollWrapperProps {
  /** id of the element with horizontal scroll. */
  targetId: string
  /** Number of thumbnails drawn in the minimap (e.g. board columns). */
  columns: number
  className?: string
  /** Minimap width in px (default 120). */
  minimapWidth?: number
  /** Minimum width of the viewport box in px (default 24). */
  minViewportWidth?: number
  style?: CSSProperties
}

/**
 * Jira-style minimap for a horizontally scrolling element.
 *
 * Performance: scrolling and dragging never set React state. The viewport box is
 * moved with `transform` (GPU) straight on the DOM, at most once per animation
 * frame; layout is only re-measured when the target resizes. The component
 * re-renders only when its props change.
 */
export const HorizontalScrollWrapper: React.FC<HorizontalScrollWrapperProps> = memo(({
  targetId,
  columns,
  className = '',
  minimapWidth = 120,
  minViewportWidth = 24,
  style
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const target = document.getElementById(targetId)
    const track = trackRef.current
    const viewport = viewportRef.current
    if (!target || !track || !viewport) return

    // Measured values (updated on resize only).
    let trackWidth = track.clientWidth
    let boxWidth = minViewportWidth
    let ratio = 1 // minimap px per content px
    let frame = 0

    const maxScroll = (): number => Math.max(0, target.scrollWidth - target.clientWidth)
    const paint = (): void => {
      frame = 0
      const x = Math.min(trackWidth - boxWidth, target.scrollLeft * ratio)
      viewport.style.transform = `translate3d(${Math.max(0, x)}px,0,0)`
      viewport.setAttribute('aria-valuenow', String(Math.round(maxScroll() === 0 ? 0 : (target.scrollLeft / maxScroll()) * 100)))
    }
    const schedule = (): void => { if (frame === 0) frame = requestAnimationFrame(paint) }
    const onScroll = (): void => {
      // Cheap guard: content width changed without a resize (cards loaded) → re-measure.
      if (target.scrollWidth !== lastScrollWidth) measure()
      else schedule()
    }
    // Created first; its callback only runs after `measure` exists.
    const resizeObserver = new ResizeObserver(() => { measure() })
    let lastScrollWidth = -1
    let observedChild: Element | null = null
    const measure = (): void => {
      // The content element can be replaced (e.g. after hydration): keep observing the current one.
      const child = target.firstElementChild
      if (child !== observedChild) {
        if (observedChild) resizeObserver.unobserve(observedChild)
        if (child) resizeObserver.observe(child)
        observedChild = child
      }
      lastScrollWidth = target.scrollWidth
      trackWidth = track.clientWidth
      const full = Math.max(1, target.scrollWidth)
      ratio = trackWidth / full
      boxWidth = Math.min(trackWidth, Math.max(minViewportWidth, target.clientWidth * ratio))
      viewport.style.width = `${boxWidth}px`
      // Hide the minimap when there is nothing to scroll.
      track.parentElement?.toggleAttribute('data-idle', maxScroll() <= 1)
      schedule()
    }

    // Move the content so the box's left edge lands at minimap x.
    const scrollToBoxX = (x: number, behavior: ScrollBehavior = 'auto'): void => {
      const clamped = Math.max(0, Math.min(trackWidth - boxWidth, x))
      target.scrollTo({ left: clamped / ratio, behavior })
    }

    // Drag the box (pointer capture: keeps working outside the minimap).
    let dragging = false
    let startX = 0
    let startBoxX = 0
    const onPointerDown = (event: PointerEvent): void => {
      if (event.button !== 0) return
      event.preventDefault()
      event.stopPropagation()
      dragging = true
      startX = event.clientX
      startBoxX = target.scrollLeft * ratio
      viewport.setPointerCapture(event.pointerId)
      viewport.dataset.dragging = 'true'
    }
    const onPointerMove = (event: PointerEvent): void => {
      if (!dragging) return
      scrollToBoxX(startBoxX + event.clientX - startX)
    }
    const onPointerUp = (event: PointerEvent): void => {
      if (!dragging) return
      dragging = false
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId)
      delete viewport.dataset.dragging
    }
    // Click anywhere on the minimap (padding included): centre the box there.
    const onTrackPointerDown = (event: PointerEvent): void => {
      if (event.target === viewport || event.button !== 0) return
      const rect = track.getBoundingClientRect()
      scrollToBoxX(event.clientX - rect.left - boxWidth / 2, 'smooth')
    }
    // Keyboard on the slider: arrows move one viewport fraction, Home/End to the edges.
    const onKeyDown = (event: KeyboardEvent): void => {
      const step = target.clientWidth * 0.8
      const moves: Record<string, number> = { ArrowRight: step, ArrowLeft: -step, PageDown: target.clientWidth, PageUp: -target.clientWidth }
      if (event.key in moves) target.scrollBy({ left: moves[event.key], behavior: 'smooth' })
      else if (event.key === 'Home') target.scrollTo({ left: 0, behavior: 'smooth' })
      else if (event.key === 'End') target.scrollTo({ left: maxScroll(), behavior: 'smooth' })
      else return
      event.preventDefault()
    }

    resizeObserver.observe(target)
    resizeObserver.observe(track)
    // Content width changes (columns added/removed) do not resize the target itself.
    const mutationObserver = new MutationObserver(measure)
    mutationObserver.observe(target, { childList: true, subtree: false })

    target.addEventListener('scroll', onScroll, { passive: true })
    viewport.addEventListener('pointerdown', onPointerDown)
    viewport.addEventListener('pointermove', onPointerMove)
    viewport.addEventListener('pointerup', onPointerUp)
    viewport.addEventListener('pointercancel', onPointerUp)
    viewport.addEventListener('keydown', onKeyDown)
    const root = track.parentElement ?? track
    root.addEventListener('pointerdown', onTrackPointerDown)
    measure()

    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      mutationObserver.disconnect()
      target.removeEventListener('scroll', onScroll)
      viewport.removeEventListener('pointerdown', onPointerDown)
      viewport.removeEventListener('pointermove', onPointerMove)
      viewport.removeEventListener('pointerup', onPointerUp)
      viewport.removeEventListener('pointercancel', onPointerUp)
      viewport.removeEventListener('keydown', onKeyDown)
      root.removeEventListener('pointerdown', onTrackPointerDown)
    }
  }, [targetId, minimapWidth, minViewportWidth, columns])

  if (columns <= 0) return null

  return (
    <div className={`${styles.minimap} ${className}`.trim()} style={{ width: minimapWidth, ...style }}>
      <div ref={trackRef} className={styles.track}>
        {Array.from({ length: columns }, (_, index) => <span key={index} className={styles.thumb} aria-hidden="true" />)}
        <div
          ref={viewportRef}
          className={styles.viewport}
          role="scrollbar"
          aria-controls={targetId}
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          aria-label="Desplazamiento horizontal del tablero"
          tabIndex={0}
        />
      </div>
    </div>
  )
})

HorizontalScrollWrapper.displayName = 'HorizontalScrollWrapper'
