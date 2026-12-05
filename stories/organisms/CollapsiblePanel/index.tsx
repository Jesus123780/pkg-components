import React, { useEffect, useId, useRef, useState } from 'react'
import styles from './styles.module.css'

export interface CollapsiblePanelProps {
  children: React.ReactNode
  label: string
  className?: string
  defaultExpanded?: boolean
  expanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  storageKey?: string
  /** The direction the handle is dragged to reveal content. */
  expandDirection?: 'up' | 'down'
  /** Optional visible control content rendered inside the drag and toggle handle. */
  handleContent?: React.ReactNode
}

interface DragSession {
  pointerId: number
  startY: number
  startHeight: number
  moved: boolean
}

const dragSlop = 5

export const CollapsiblePanel = ({
  children,
  label,
  className,
  defaultExpanded = true,
  expanded,
  onExpandedChange,
  storageKey,
  expandDirection = 'up',
  handleContent
}: CollapsiblePanelProps) => {
  const id = useId()
  const content = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<DragSession | null>(null)
  const skipClick = useRef(false)
  const [internalExpanded, setInternalExpanded] = useState(() => {
    if (!storageKey || typeof window === 'undefined') return defaultExpanded
    try {
      const saved = window.localStorage.getItem(storageKey)
      return saved === null ? defaultExpanded : saved === 'true'
    } catch {
      return defaultExpanded
    }
  })
  const [contentHeight, setContentHeight] = useState<number>()
  const [dragHeight, setDragHeight] = useState<number>()
  const isExpanded = expanded ?? internalExpanded
  const direction = expandDirection === 'up' ? -1 : 1

  useEffect(() => {
    const body = content.current
    if (!body) return
    const measure = (): void => { setContentHeight(body.getBoundingClientRect().height) }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(body)
    return () => { observer.disconnect() }
  }, [])

  const setExpanded = (next: boolean): void => {
    if (next === isExpanded) return
    if (expanded === undefined) {
      setInternalExpanded(next)
      if (storageKey) {
        try { window.localStorage.setItem(storageKey, String(next)) } catch { /* Storage can be unavailable in private browsing. */ }
      }
    }
    onExpandedChange?.(next)
  }

  const startDrag = (event: React.PointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0 || drag.current) return
    skipClick.current = false
    drag.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: viewport.current?.getBoundingClientRect().height ?? 0,
      moved: false
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const moveDrag = (event: React.PointerEvent<HTMLButtonElement>): void => {
    const session = drag.current
    if (session?.pointerId !== event.pointerId) return
    const delta = (event.clientY - session.startY) * direction
    if (!session.moved && Math.abs(delta) < dragSlop) return
    session.moved = true
    const max = content.current?.getBoundingClientRect().height ?? 0
    setDragHeight(Math.min(max, Math.max(0, session.startHeight + delta)))
  }

  const finishDrag = (event: React.PointerEvent<HTMLButtonElement>): void => {
    const session = drag.current
    if (session?.pointerId !== event.pointerId) return
    drag.current = null
    setDragHeight(undefined)
    if (event.type !== 'pointerup') return

    const delta = (event.clientY - session.startY) * direction
    skipClick.current = session.moved || Math.abs(delta) >= dragSlop
    if (!skipClick.current) return

    const height = content.current?.getBoundingClientRect().height ?? 0
    const threshold = Math.max(dragSlop, Math.min(32, height / 2))
    if (Math.abs(delta) >= threshold) setExpanded(delta > 0)
  }

  const openKey = expandDirection === 'up' ? 'ArrowUp' : 'ArrowDown'
  const closeKey = expandDirection === 'up' ? 'ArrowDown' : 'ArrowUp'
  const handle = (
    <button
      type='button'
      className={`${styles.handle} ${handleContent ? styles.handleWithContent : ''}`}
      aria-controls={id}
      aria-expanded={isExpanded}
      aria-label={`${isExpanded ? 'Reducir' : 'Ampliar'} ${label}`}
      title={isExpanded ? `Reducir ${label}` : `Ampliar ${label}`}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={finishDrag}
      onClick={event => {
        if (skipClick.current && event.detail > 0) {
          skipClick.current = false
          return
        }
        setExpanded(!isExpanded)
      }}
      onKeyDown={event => {
        if (event.key !== openKey && event.key !== closeKey) return
        event.preventDefault()
        setExpanded(event.key === openKey)
      }}
    >
      {handleContent ?? <span className={styles.grip} aria-hidden='true' />}
    </button>
  )

  return (
    <div className={className}>
      {expandDirection === 'up' && handle}
      <div
        ref={viewport}
        id={id}
        className={styles.viewport}
        aria-hidden={!isExpanded}
        inert={!isExpanded}
        data-dragging={dragHeight !== undefined}
        style={{ height: dragHeight ?? (isExpanded ? contentHeight : 0) }}
      >
        <div ref={content} className={styles.content}>{children}</div>
      </div>
      {expandDirection === 'down' && handle}
    </div>
  )
}
