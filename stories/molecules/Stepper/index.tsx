'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import styles from './styles.module.css'

/** Contador en la esquina superior derecha del texto de una pestaña; sin cantidad positiva no se pinta. */
export interface StepperBadge {
  count: number
  /** Texto accesible: «{count} {label}» (p. ej. «3 correcciones pendientes»). */
  label?: string
}

export interface StepperProps {
  mode?: 'initial' | 'simple' | 'line'
  active: number
  steps: readonly React.ReactNode[]
  style?: React.CSSProperties
  onOver?: boolean
  onClick: (step: number) => void
  ariaLabel?: string
  id?: string
  panelIds?: readonly string[]
  compact?: boolean
  /** Contadores por posición, en el mismo orden que `steps`. */
  badges?: ReadonlyArray<StepperBadge | null | undefined>
  /** Bloquea el cambio de pestaña (p. ej. mientras una operación pendiente fija la selección). */
  disabled?: boolean
}

type TrackStyle = React.CSSProperties & {
  '--stepper-position': number
  '--tab-count': number
}

type TabStyle = React.CSSProperties & { '--tab-index': number }

interface Gesture {
  id: number
  target: HTMLButtonElement
  startX: number
  startY: number
  originX: number
  indicesPerPixel: number
  grabOffset: number
  count: number
  dragged: boolean
}

const MAX_BADGE = 99
const DRAG_THRESHOLD = 5
const SELECTION_CONFIRMATION_MS = 250
const clamp = (value: number, max: number): number =>
  Math.max(0, Math.min(Number.isFinite(value) ? value : 0, max))

const pointerPosition = (gesture: Gesture, clientX: number): number =>
  (clientX - gesture.originX) * gesture.indicesPerPixel - 0.5 - gesture.grabOffset

export const Stepper = ({
  mode = 'initial', active, steps, style, onOver = false, onClick,
  ariaLabel = 'Pestañas', id, panelIds, compact = false, badges, disabled = false
}: StepperProps) => {
  const generatedId = useId()
  const baseId = id ?? generatedId
  const track = useRef<HTMLDivElement>(null)
  const slider = useRef<HTMLSpanElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const skipClick = useRef(false)
  const [drag, setDrag] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [drop, setDrop] = useState<{ from: number, to: number } | null>(null)

  const last = steps.length - 1
  const selected = Math.round(clamp(active, last))
  const pendingDrop = drop?.from === selected && drop.to <= last ? drop : null
  const position = clamp(drag ?? pendingDrop?.to ?? (onOver ? hover : null) ?? selected, last)

  useEffect(() => {
    if (drop === null) return
    if (pendingDrop === null) {
      setDrop(null)
      return
    }
    // Allow a deferred controlled update to confirm the destination. If the
    // caller keeps the old selection, return to it after the drop animation.
    const timeout = window.setTimeout(() => {
      setHover(null)
      setDrop(null)
    }, SELECTION_CONFIRMATION_MS)
    return () => window.clearTimeout(timeout)
  }, [drop, pendingDrop])

  const focusTab = (index: number): void => {
    track.current?.querySelector<HTMLButtonElement>(
      `button[data-index="${index}"]`
    )?.focus({ preventScroll: true })
  }

  const clearGesture = (): void => {
    const current = gesture.current
    gesture.current = null
    if (current?.target.hasPointerCapture(current.id)) {
      current.target.releasePointerCapture(current.id)
    }
    setDrag(null)
    setHover(null)
  }

  const cancel = (restoreFocus = false): void => {
    if (!gesture.current) return
    skipClick.current = true
    clearGesture()
    if (restoreFocus) focusTab(selected)
  }

  const press = (event: React.PointerEvent<HTMLButtonElement>): void => {
    // Disabled: Chrome still dispatches pointer events on disabled buttons, so the drag must be ignored here.
    if (disabled || !event.isPrimary || event.button !== 0 || gesture.current) return
    skipClick.current = false
    if (last < 1 || !slider.current || !track.current) return

    const rail = track.current.getBoundingClientRect()
    if (rail.width <= 0) return
    const rtl = getComputedStyle(track.current).direction === 'rtl'
    const indicesPerPixel = (rtl ? -1 : 1) * steps.length / rail.width
    const rect = slider.current.getBoundingClientRect()
    const inside = event.clientX >= rect.left && event.clientX <= rect.right
    const center = (rect.left + rect.right) / 2

    gesture.current = {
      id: event.pointerId,
      target: event.currentTarget,
      startX: event.clientX,
      startY: event.clientY,
      originX: rtl ? rail.right : rail.left,
      indicesPerPixel,
      grabOffset: inside ? (event.clientX - center) * indicesPerPixel : 0,
      count: steps.length,
      dragged: false
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    if (inside) {
      // Freeze an in-flight transition at the same position used for the grab offset.
      const visualPosition = (center - gesture.current.originX) * indicesPerPixel - 0.5
      flushSync(() => setDrag(clamp(visualPosition, last)))
    }
  }

  const move = (event: React.PointerEvent<HTMLButtonElement>, index: number): void => {
    if (disabled) return
    const current = gesture.current
    if (!current) {
      if (onOver && event.pointerType === 'mouse' && event.buttons === 0) setHover(index)
      return
    }
    if (current.id !== event.pointerId) return
    if (current.count !== steps.length) {
      cancel()
      return
    }

    if (!current.dragged) {
      const dx = Math.abs(event.clientX - current.startX)
      const dy = Math.abs(event.clientY - current.startY)
      if (dy >= DRAG_THRESHOLD && dy > dx) {
        cancel()
        return
      }
      if (dx < DRAG_THRESHOLD) return
      current.dragged = true
    }
    const nextPosition = clamp(pointerPosition(current, event.clientX), last)
    flushSync(() => setDrag(nextPosition))
  }

  const release = (event: React.PointerEvent<HTMLButtonElement>): void => {
    const current = gesture.current
    if (!current || current.id !== event.pointerId) return
    if (current.count !== steps.length) {
      cancel()
      return
    }
    if (!current.dragged) {
      const rect = event.currentTarget.getBoundingClientRect()
      skipClick.current = event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom
      // Let the browser dispatch the normal click before implicit capture release.
      gesture.current = null
      setDrag(null)
      setHover(null)
      return
    }

    const next = Math.round(clamp(pointerPosition(current, event.clientX), last))
    skipClick.current = true
    // Commit the last drag style before enabling the snap transition, even
    // when pointermove and pointerup arrive before the next browser frame.
    slider.current?.getBoundingClientRect()
    // Preserve pointer capture until implicit release after pointerup.
    gesture.current = null
    setDrag(null)
    setHover(null)
    setDrop(next === selected ? null : { from: selected, to: next })
    focusTab(next)
    if (next !== selected || pendingDrop !== null) onClick(next)
  }

  const cancelPointer = (event: React.PointerEvent<HTMLButtonElement>): void => {
    if (gesture.current?.id === event.pointerId) cancel()
  }

  const keyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (disabled) return
    if (event.key === 'Escape') {
      if (gesture.current) {
        event.preventDefault()
        event.stopPropagation()
        cancel(true)
      }
      return
    }
    if (gesture.current) return
    const forward = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    let next: number
    switch (event.key) {
      case 'ArrowRight':
        next = (index + forward + steps.length) % steps.length
        break
      case 'ArrowLeft':
        next = (index - forward + steps.length) % steps.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = last
        break
      default: return
    }
    event.preventDefault()
    setDrop(null)
    setHover(null)
    focusTab(next)
    if (next !== selected) onClick(next)
  }

  if (steps.length === 0) return null

  const trackStyle: TrackStyle = {
    '--stepper-position': position,
    '--tab-count': steps.length
  }

  return (
    <div className={styles.container} data-mode={mode} data-compact={compact || undefined} style={{ ...style, '--tab-count': steps.length } as React.CSSProperties}>
      <div
        ref={track}
        aria-label={ariaLabel}
        aria-orientation='horizontal'
        className={styles.track}
        data-dragging={drag !== null || undefined}
        data-disabled={disabled || undefined}
        role='tablist'
        style={trackStyle}
        onPointerLeave={() => setHover(null)}
      >
        <span ref={slider} aria-hidden='true' className={styles.slider} />
        {steps.map((title, index) => {
          const tabStyle: TabStyle = { '--tab-index': index }
          const badge = badges?.[index]
          return (
            <button
              key={React.isValidElement(title) && title.key != null ? title.key : index}
              id={`${baseId}-tab-${index}`}
              aria-controls={panelIds?.[index]}
              aria-selected={selected === index}
              className={`${styles.tab}${index === selected ? ' active' : ''}`}
              data-index={index}
              disabled={disabled}
              data-highlighted={index === Math.round(position) || undefined}
              role='tab'
              style={tabStyle}
              tabIndex={index === selected ? 0 : -1}
              title={typeof title === 'string' ? title : undefined}
              type='button'
              onClick={event => {
                if (disabled) return
                if (skipClick.current && event.detail > 0) {
                  skipClick.current = false
                  return
                }
                setDrop(null)
                setHover(null)
                onClick(index)
              }}
              onKeyDown={event => keyDown(event, index)}
              onLostPointerCapture={cancelPointer}
              onPointerCancel={cancelPointer}
              onPointerDown={press}
              onPointerMove={event => move(event, index)}
              onPointerUp={release}
            >
              {badge != null && badge.count > 0
                ? (
                  <span className={styles.anchor}>
                    <span className={styles.label}>{title}</span>
                    <span aria-label={`${badge.count}${badge.label != null ? ` ${badge.label}` : ''}`} className={styles.badge} role='img'>{badge.count > MAX_BADGE ? `${MAX_BADGE}+` : badge.count}</span>
                  </span>
                  )
                : <span className={styles.label}>{title}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
