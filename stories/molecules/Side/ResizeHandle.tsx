'use client'

import React from 'react'

import styles from './styles.module.css'

export interface LateralModalResize {
  /** Ancho actual en px (controlado por el consumidor). */
  width: number
  min: number
  max: number
  /** Ancho nuevo durante el arrastre o con el teclado (ya acotado a min/max). */
  onResize: (width: number) => void
  /** Fin del arrastre o de la tecla: momento para persistir la preferencia. */
  onResizeEnd?: (width: number) => void
  /** Nombre accesible del separador. */
  label?: string
  /** Paso de las flechas en px; con Shift se multiplica por 4. */
  step?: number
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.round(value)))

/**
 * Separador redimensionable en el borde interior de un panel lateral (ratón, táctil y teclado).
 * El panel queda anclado a su lado: en un panel a la derecha, arrastrar hacia la izquierda lo ensancha.
 * @param props Ancho controlado, límites y callbacks; `side` es el lado donde está anclado el panel.
 * @returns Separador accesible (role="separator", WAI-ARIA window splitter).
 */
export const ResizeHandle: React.FC<LateralModalResize & { side: 'left' | 'right' }> = ({
  width, min, max, onResize, onResizeEnd, label = 'Redimensionar panel', step = 24, side
}) => {
  const [dragging, setDragging] = React.useState(false)
  const drag = React.useRef<{ startX: number, startWidth: number, last: number, frame: number | null } | null>(null)
  // Panel a la derecha: crece hacia la izquierda (dx negativo ensancha).
  const direction = side === 'right' ? -1 : 1

  const finish = React.useCallback(() => {
    const current = drag.current
    if (current === null) return
    if (current.frame !== null) window.cancelAnimationFrame(current.frame)
    drag.current = null
    setDragging(false)
    document.body.style.removeProperty('user-select')
    document.body.style.removeProperty('cursor')
    onResizeEnd?.(current.last)
  }, [onResizeEnd])

  React.useEffect(() => () => { if (drag.current !== null) finish() }, [finish])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    drag.current = { startX: event.clientX, startWidth: width, last: width, frame: null }
    setDragging(true)
    // Sin selección accidental de texto ni cambio de cursor al cruzar otros elementos.
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    const current = drag.current
    if (current === null) return
    const next = clamp(current.startWidth + (event.clientX - current.startX) * direction, min, max)
    if (next === current.last) return
    current.last = next
    // Un ajuste por cuadro: el panel no se vuelve a pintar por cada evento del puntero.
    if (current.frame !== null) return
    current.frame = window.requestAnimationFrame(() => {
      if (drag.current === null) return
      drag.current.frame = null
      onResize(drag.current.last)
    })
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const delta = step * (event.shiftKey ? 4 : 1)
    const grow = side === 'right' ? 'ArrowLeft' : 'ArrowRight'
    const shrink = side === 'right' ? 'ArrowRight' : 'ArrowLeft'
    let next: number | null = null
    if (event.key === grow) next = width + delta
    else if (event.key === shrink) next = width - delta
    else if (event.key === 'Home') next = min
    else if (event.key === 'End') next = max
    if (next === null) return
    event.preventDefault()
    const bounded = clamp(next, min, max)
    onResize(bounded)
    onResizeEnd?.(bounded)
  }

  return (
    <div
      role='separator'
      aria-orientation='vertical'
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      tabIndex={0}
      data-dragging={dragging ? 'true' : undefined}
      className={`${styles.resizeHandle} ${side === 'right' ? styles['resizeHandle--right'] : styles['resizeHandle--left']}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onKeyDown={onKeyDown}
    />
  )
}
