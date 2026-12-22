'use client'

import React from 'react'
import { createPortal } from 'react-dom'
import styled, { css } from 'styled-components'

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

interface TooltipTextProps {
  $position: TooltipPosition
  $bottom?: string
  $left?: string
  $showArrow: boolean
  $hover: boolean
  $arrowOffset?: TooltipPosition
  $rotate?: string
  $borderRadius?: string
}

const TooltipContainer = styled.span<{ $hover: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  vertical-align: middle;

  ${({ $hover }) => $hover && css`
    &:hover > [role='tooltip'],
    &:focus-within > [role='tooltip'] {
      opacity: 1;
      visibility: visible;
    }
  `}
`

const TooltipText = styled.span<TooltipTextProps>`
  position: absolute;
  z-index: 1000;
  display: block;
  width: max-content;
  max-width: 220px;
  padding: 6px 9px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: ${({ $borderRadius }) => $borderRadius ?? '6px'};
  background: #262626;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  color: #fff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  text-align: center;
  white-space: normal;
  pointer-events: none;
  opacity: ${({ $hover }) => ($hover ? 0 : 1)};
  visibility: ${({ $hover }) => ($hover ? 'hidden' : 'visible')};
  transition: opacity 140ms ease, transform 140ms ease, visibility 140ms ease;

  ${({ $position, $bottom, $left }) => {
    if ($position === 'bottom') {
      return css`
        top: calc(100% + 8px);
        left: ${$left ?? '50%'};
        margin-left: var(--tooltip-shift, 0px);
        transform: translateX(-50%) translateY(-4px);
      `
    }
    if ($position === 'left') {
      return css`
        top: 50%;
        right: calc(100% + 8px);
        transform: translateY(-50%);
      `
    }
    if ($position === 'right') {
      return css`
        top: 50%;
        left: calc(100% + 8px);
        transform: translateY(-50%);
      `
    }
    return css`
      bottom: ${$bottom ?? 'calc(100% + 8px)'};
      left: ${$left ?? '50%'};
      margin-left: var(--tooltip-shift, 0px);
      transform: translateX(-50%) translateY(4px);
    `
  }}

  ${({ $showArrow, $position }) => $showArrow && css`
    &::after {
      content: '';
      position: absolute;
      width: 7px;
      height: 7px;
      background: #262626;
      transform: rotate(45deg);
    }

    ${$position === 'top' && css`
      &::after {
        bottom: -4px;
        left: calc(50% - 4px - var(--tooltip-shift, 0px));
        border-right: 1px solid rgba(255, 255, 255, 0.12);
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}

    ${$position === 'bottom' && css`
      &::after {
        top: -4px;
        left: calc(50% - 4px - var(--tooltip-shift, 0px));
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        border-left: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}

    ${$position === 'left' && css`
      &::after {
        top: calc(50% - 4px);
        right: -4px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        border-right: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}

    ${$position === 'right' && css`
      &::after {
        top: calc(50% - 4px);
        left: -4px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
        border-left: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}
  `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

/**
 * Zero-size fixed anchor placed on the trigger edge; the tooltip positions itself against it.
 * Máximo z-index admitido: los modales usan --z-index-modal (que el navegador limita a ese valor) y el
 * portal se agrega después en el DOM, así el tooltip queda sobre paneles y modales.
 */
const PortalAnchor = styled.span`
  position: fixed;
  z-index: 2147483647;
  width: 0;
  height: 0;
  pointer-events: none;
`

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
  const shiftStyle: React.CSSProperties & Record<'--tooltip-shift', string> = { '--tooltip-shift': `${shift}px` }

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
      <TooltipContainer
        $hover={false}
        onBlur={hide}
        onFocus={show}
        onMouseEnter={show}
        onMouseLeave={hide}
        ref={containerRef}
      >
        {trigger}
        {anchor !== null && typeof document !== 'undefined' && createPortal(
          <PortalAnchor style={{ top: anchor.top, left: anchor.left }}>
            <TooltipText
              $arrowOffset={_arrowOffset}
              $borderRadius={borderRadius}
              $bottom={bottom}
              $hover={false}
              $left={left}
              $position={position}
              $rotate={_rotate}
              $showArrow={showArrow}
              id={tooltipId}
              ref={textRef}
              role='tooltip'
              style={shift !== 0 ? shiftStyle : undefined}
            >
              {text}
            </TooltipText>
          </PortalAnchor>,
          document.body
        )}
      </TooltipContainer>
    )
  }

  return (
    <TooltipContainer $hover={hover}>
      {trigger}
      <TooltipText
        $arrowOffset={_arrowOffset}
        $borderRadius={borderRadius}
        $bottom={bottom}
        $hover={hover}
        $left={left}
        $position={position}
        $rotate={_rotate}
        $showArrow={showArrow}
        id={tooltipId}
        role='tooltip'
      >
        {text}
      </TooltipText>
    </TooltipContainer>
  )
}
