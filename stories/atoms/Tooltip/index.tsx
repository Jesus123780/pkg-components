'use client'

import React from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import type { CSSVariables } from '../../../types/cssVariables'
import styles from './styles.module.css'

export * from './PositionTooltip'

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right'

interface TooltipProps {
  text: string
  position?: TooltipPosition
  bottom?: string
  left?: string
  showArrow?: boolean
  /** Show on hover and keyboard focus. False keeps the tooltip visible. */
  hover?: boolean
  arrowOffset?: TooltipPosition
  rotate?: string
  borderRadius?: string
  /**
   * Renders the tooltip in `document.body` with fixed positioning. Use it inside containers
   * that clip their content (tables, scroll areas, sticky headers). Default: false.
   */
  portal?: boolean
  /** Disparador. Un elemento recibe `aria-describedby`; texto u otros nodos se envuelven en un span enfocable. */
  children: React.ReactNode
}

interface AnchorPoint { top: number, left: number }

/** Separación mínima entre el tooltip y el borde de la ventana. */
const VIEWPORT_MARGIN = 8

/**
 * Desplazamiento horizontal que devuelve a la ventana un tooltip que se sale por un lado.
 * `left`/`right` son los bordes de la caja sin desplazar.
 */
export const viewportShift = (left: number, right: number, viewportWidth: number, margin = VIEWPORT_MARGIN): number => {
  if (right - left >= viewportWidth - margin * 2) return margin - left
  if (left < margin) return margin - left
  if (right > viewportWidth - margin) return viewportWidth - margin - right
  return 0
}

const anchorFor = (rect: DOMRect, position: TooltipPosition): AnchorPoint => {
  if (position === 'bottom') return { top: rect.bottom, left: rect.left + rect.width / 2 }
  if (position === 'left') return { top: rect.top + rect.height / 2, left: rect.left }
  if (position === 'right') return { top: rect.top + rect.height / 2, left: rect.right }
  return { top: rect.top, left: rect.left + rect.width / 2 }
}

export const Tooltip: React.FC<TooltipProps> = ({
  text,
  position = 'top',
  bottom,
  left,
  showArrow = true,
  hover = true,
  arrowOffset: _arrowOffset,
  rotate: _rotate,
  borderRadius,
  portal = false,
  children
}) => {
  const tooltipId = React.useId()
  const containerRef = React.useRef<HTMLSpanElement>(null)
  const [anchor, setAnchor] = React.useState<AnchorPoint | null>(null)
  const textRef = React.useRef<HTMLSpanElement>(null)
  /** Desplazamiento horizontal (px) que mantiene el tooltip del portal dentro de la ventana. */
  const [shift, setShift] = React.useState(0)
  const textClassName = clsx(styles.text, styles[position], showArrow && styles.arrow)
  /** Solo se definen las variables con valor; el resto usa el predeterminado del CSS. */
  const textStyle: CSSVariables = {
    '--tooltip-bottom': bottom,
    '--tooltip-left': left,
    '--tooltip-radius': borderRadius,
    '--tooltip-shift': shift !== 0 ? `${shift}px` : undefined
  }

  // Tras pintar el tooltip se mide; si se sale por un lado se corre lo justo y la flecha sigue en el disparador.
  React.useLayoutEffect(() => {
    if (!portal || anchor === null || (position !== 'top' && position !== 'bottom')) { setShift(0); return }
    const rect = textRef.current?.getBoundingClientRect()
    if (rect === undefined || rect.width === 0) return
    setShift(current => viewportShift(rect.left - current, rect.right - current, document.documentElement.clientWidth))
  }, [anchor, portal, position, text])

  const show = React.useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (rect !== undefined) setAnchor(anchorFor(rect, position))
  }, [position])
  const hide = React.useCallback(() => setAnchor(null), [])

  // A fixed tooltip would drift from its trigger while scrolling: close it instead.
  React.useEffect(() => {
    if (!portal || anchor === null) return undefined
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [anchor, hide, portal])
  // Texto u otros nodos sin props se envuelven en un span enfocable para poder describirlos.
  const element = React.isValidElement<{ 'aria-describedby'?: string }>(children)
    ? children
    : <span tabIndex={0}>{children}</span>
  const describedBy = element.props['aria-describedby']
  const trigger = React.cloneElement(element, {
    'aria-describedby': [describedBy, tooltipId].filter(Boolean).join(' ')
  })

  if (portal) {
    return (
      <span
        className={styles.container}
        onBlur={hide}
        onFocus={show}
        onMouseEnter={show}
        onMouseLeave={hide}
        ref={containerRef}
      >
        {trigger}
        {anchor !== null && typeof document !== 'undefined' && createPortal(
          <span className={styles.portalAnchor} style={{ top: anchor.top, left: anchor.left }}>
            <span
              className={textClassName}
              id={tooltipId}
              ref={textRef}
              role='tooltip'
              style={textStyle}
            >
              {text}
            </span>
          </span>,
          document.body
        )}
      </span>
    )
  }

  return (
    <span className={clsx(styles.container, hover && styles.onHover)}>
      {trigger}
      <span
        className={textClassName}
        id={tooltipId}
        role='tooltip'
        style={textStyle}
      >
        {text}
      </span>
    </span>
  )
}
