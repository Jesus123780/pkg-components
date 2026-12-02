'use client'

import React, { useRef, useState } from 'react'

import styles from './styles.module.css'

interface StepperProps {
  mode?: 'initial' | 'simple' | 'line'
  active: number
  steps: readonly React.ReactNode[]
  style?: React.CSSProperties
  onOver?: boolean
  onClick: (step: number) => void
  ariaLabel?: string
}

type TrackStyle = React.CSSProperties & {
  '--venty-stepper-position': number
  '--tab-count': number
}

type TabStyle = React.CSSProperties & { '--tab-index': number }

interface Gesture {
  id: number
  startX: number
  startY: number
  originX: number
  indicesPerPixel: number
  grabOffset: number
  dragged: boolean
}

const clamp = (value: number, max: number): number =>
  Math.max(0, Math.min(value, max))

const pointerPosition = (gesture: Gesture, clientX: number): number =>
  (clientX - gesture.originX) * gesture.indicesPerPixel - 0.5 - gesture.grabOffset

export const Stepper = ({
  mode = 'initial', active, steps, style, onOver = false, onClick,
  ariaLabel = 'Pestañas'
}: StepperProps) => {
  const track = useRef<HTMLDivElement>(null)
  const slider = useRef<HTMLSpanElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const skipClick = useRef(false)
  const [drag, setDrag] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)

  const last = steps.length - 1
  const selected = clamp(active, last)
  const preview = onOver ? hover : null
  const position = clamp(drag ?? preview ?? selected, last)

  const focusTab = (index: number): void => {
    track.current?.querySelector<HTMLButtonElement>(
      `button[data-index="${index}"]`
    )?.focus({ preventScroll: true })
  }

  const press = (event: React.PointerEvent<HTMLButtonElement>): void => {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return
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
      startX: event.clientX,
      startY: event.clientY,
      originX: rtl ? rail.right : rail.left,
      indicesPerPixel,
      grabOffset: inside ? (event.clientX - center) * indicesPerPixel : 0,
      dragged: false
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const move = (event: React.PointerEvent<HTMLButtonElement>, index: number): void => {
    const current = gesture.current
    if (!current) {
      if (onOver && event.pointerType === 'mouse' && event.buttons === 0) setHover(index)
      return
    }
    if (current.id !== event.pointerId) return

    if (!current.dragged) {
      const dx = Math.abs(event.clientX - current.startX)
      const dy = Math.abs(event.clientY - current.startY)
      if (dx < 5 || dy > dx) return
      current.dragged = true
    }
    setDrag(clamp(pointerPosition(current, event.clientX), last))
  }

  const release = (event: React.PointerEvent<HTMLButtonElement>): void => {
    const current = gesture.current
    if (!current || current.id !== event.pointerId) return
    gesture.current = null
    if (!current.dragged) {
      const rect = event.currentTarget.getBoundingClientRect()
      skipClick.current = event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom
      return
    }

    const next = Math.round(clamp(pointerPosition(current, event.clientX), last))
    skipClick.current = true
    setHover(null)
    setDrag(null)
    focusTab(next)
    if (next !== selected) onClick(next)
  }

  const cancel = (): void => {
    if (!gesture.current) return
    skipClick.current = true
    gesture.current = null
    setHover(null)
    setDrag(null)
    focusTab(selected)
  }

  const cancelPointer = (event: React.PointerEvent<HTMLButtonElement>): void => {
    if (gesture.current?.id === event.pointerId) cancel()
  }

  const keyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (event.key === 'Escape') {
      cancel()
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
    setHover(null)
    focusTab(next)
    if (next !== selected) onClick(next)
  }

  if (steps.length === 0) return null

  const trackStyle: TrackStyle = {
    '--venty-stepper-position': position,
    '--tab-count': steps.length
  }

  return (
    <div className={styles.container} data-mode={mode} style={style}>
      <div
        ref={track}
        aria-label={ariaLabel}
        aria-orientation='horizontal'
        className={styles.track}
        data-dragging={drag !== null || undefined}
        role='tablist'
        style={trackStyle}
        onPointerLeave={() => setHover(null)}
      >
        <span
          ref={slider}
          aria-hidden='true'
          className={styles.slider}
        />
        {steps.map((title, index) => {
          const tabStyle: TabStyle = { '--tab-index': index }

          return (
            <button
              key={React.isValidElement(title) && title.key != null ? title.key : index}
              aria-selected={selected === index}
              className={`${styles.tab}${index === selected ? ' active' : ''}`}
              data-index={index}
              data-highlighted={index === Math.round(position) || undefined}
              role='tab'
              style={tabStyle}
              tabIndex={index === selected ? 0 : -1}
              type='button'
              onClick={event => {
                if (skipClick.current && event.detail > 0) {
                  skipClick.current = false
                  return
                }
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
              <span className={styles.label}>{title}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
