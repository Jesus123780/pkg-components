'use client'

import React, { useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { hiddenLanes, nextScrollLeft, type LaneBox } from './scrollHints.helpers'
import styles from './styles.module.css'

type Side = 'left' | 'right'

interface HintState {
  /** Queda recorrido hacia ese lado. */
  left: boolean
  right: boolean
  /** Columnas fuera de la vista (o casi) por cada lado. */
  hiddenLeft: number
  hiddenRight: number
}

interface ScrollHintsProps {
  id?: string
  ariaLabel: string
  /** Tarjetas de cada columna, en orden: alimentan el contador de lo que queda fuera. */
  counts: readonly number[]
  /** Cambia cuando la fila de columnas se vuelve a montar o cambia de composición. */
  layoutKey: string
  children: ReactNode
}

const NONE: HintState = { left: false, right: false, hiddenLeft: 0, hiddenRight: 0 }

const readLanes = (scroller: HTMLElement): LaneBox[] => {
  const origin = scroller.getBoundingClientRect().left + scroller.clientLeft
  return Array.from(scroller.querySelectorAll<HTMLElement>(':scope > * > section')).map(lane => {
    const { left, right } = lane.getBoundingClientRect()
    return { start: left - origin, end: right - origin }
  })
}

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`

/** Fila con scroll horizontal que avisa, en cada borde, de las columnas y tarjetas que no se ven. */
export const ScrollHints = ({ id, ariaLabel, counts, layoutKey, children }: ScrollHintsProps): ReactElement => {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const buttons = useRef<Record<Side, HTMLButtonElement | null>>({ left: null, right: null })
  const [state, setState] = useState<HintState>(NONE)

  const measure = useCallback((): void => {
    const scroller = scrollerRef.current
    if (scroller === null) return
    const max = scroller.scrollWidth - scroller.clientWidth
    const left = scroller.scrollLeft > 1
    const right = scroller.scrollLeft < max - 1
    const hidden = hiddenLanes(readLanes(scroller), scroller.clientWidth)
    const next: HintState = { left, right, hiddenLeft: left ? hidden.left : 0, hiddenRight: right ? hidden.right : 0 }
    // El botón desaparece al llegar al borde: el foco pasa a la región en vez de perderse.
    const focused = document.activeElement
    if (focused !== null && ((!left && focused === buttons.current.left) || (!right && focused === buttons.current.right))) {
      scroller.focus({ preventScroll: true })
    }
    setState(current => (Object.keys(next) as Array<keyof HintState>).every(key => current[key] === next[key]) ? current : next)
  }, [])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (scroller === null) return
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => { measure() })
    observer.observe(scroller)
    if (scroller.firstElementChild !== null) observer.observe(scroller.firstElementChild)
    return () => { observer.disconnect() }
  }, [layoutKey, measure])

  const step = (side: Side): void => {
    const scroller = scrollerRef.current
    if (scroller === null) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    scroller.scrollTo({
      left: nextScrollLeft(readLanes(scroller), scroller.clientWidth, scroller.scrollLeft, side),
      behavior: reduced ? 'auto' : 'smooth'
    })
  }

  const renderHint = (side: Side): ReactNode => {
    if (!state[side]) return null
    const lanes = side === 'left' ? state.hiddenLeft : state.hiddenRight
    const hiddenCounts = lanes === 0 ? [] : side === 'left' ? counts.slice(0, lanes) : counts.slice(-lanes)
    const cards = hiddenCounts.reduce((total, count) => total + count, 0)
    const where = side === 'left' ? 'a la izquierda' : 'a la derecha'
    const label = lanes === 0
      ? `Ver más ${where}`
      : `Ver más ${where}: ${plural(lanes, 'columna', 'columnas')}, ${plural(cards, 'tarjeta', 'tarjetas')}`
    return (
      <div className={styles.scrollHint} data-side={side}>
        <button
          ref={node => { buttons.current[side] = node }}
          type="button"
          className={styles.scrollHintButton}
          aria-label={label}
          title={label}
          onClick={() => { step(side) }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d={side === 'left' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
          </svg>
          {cards > 0 && <span className={styles.scrollHintCount} aria-hidden="true">{cards > 99 ? '99+' : cards}</span>}
        </button>
      </div>
    )
  }

  return (
    <div className={styles.scrollHints}>
      {renderHint('left')}
      <div
        ref={scrollerRef}
        id={id}
        className={styles.groupScroll}
        // Focusable so keyboard users can scroll this region horizontally.
        tabIndex={0}
        role="region"
        aria-label={ariaLabel}
        onScroll={measure}
      >
        {children}
      </div>
      {renderHint('right')}
    </div>
  )
}
