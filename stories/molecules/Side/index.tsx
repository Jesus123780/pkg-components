'use client'

import React from 'react'
import styles from './styles.module.css'
import { useSlideTransition } from './useSlideTransition'
import { type LateralModalResize, ResizeHandle } from './ResizeHandle'
import { Portal } from '../../organisms'
import { Overline } from '../../atoms'
import { getGlobalStyle } from '../../../helpers'
import { isTopOverlay, markEscapeConsumed, type OverlayEntry, registerOverlay, wasEscapeConsumed } from '../../../utils/overlayStack'

export type { LateralModalResize } from './ResizeHandle'

export type SlideDirection = 'left' | 'right' | 'top' | 'bottom'

export interface LateralModalProps {
  open: boolean
  direction?: SlideDirection
  children: React.ReactNode
  style?: React.CSSProperties
  handleClose?: () => void
  ariaLabel?: string
  className?: string
  duration?: number
  /** Capa del fondo oscuro. Solo para un panel abierto sobre otro: el fondo debe tapar al de abajo. */
  overlayZIndex?: string
  /**
   * Opcional: ancho redimensionable con un separador en el borde interior (solo paneles left/right).
   * El consumidor controla el ancho (`resize.width`) y lo aplica en `style.width`.
   */
  resize?: LateralModalResize
}

/**
 * LateralModal
 *
 * Reusable slide-in panel that animates using transform only.
 */
export const LateralModal: React.FC<LateralModalProps> = ({
  open,
  direction = 'right',
  children,
  style = {},
  handleClose = () => {
    // no-op default
    // eslint-disable-next-line no-console
    console.warn('LateralModal: handleClose not provided')
  },
  ariaLabel = 'Lateral panel',
  className = '',
  duration = 400,
  overlayZIndex,
  resize
}) => {
  const safeOpen = typeof open === 'boolean' ? open : Boolean(open)
  if (typeof open !== 'boolean') {
    // eslint-disable-next-line no-console
    console.error(
      `LateralModal: "open" expected boolean but received ${typeof open}. Coercing to ${safeOpen}.`
    )
  }

  const allowed: SlideDirection[] = ['left', 'right', 'top', 'bottom']
  const safeDirection: SlideDirection = allowed.includes(direction) ? direction : 'right'
  if (direction !== safeDirection) {
    // eslint-disable-next-line no-console
    console.warn(
      `LateralModal: Unsupported direction "${direction}", falling back to "${safeDirection}".`
    )
  }

  const { mounted, stage } = useSlideTransition({ open: safeOpen, duration })

  // Shared overlay stack: with a modal above (or another panel), only the topmost one closes on Escape.
  const overlayEntryRef = React.useRef<OverlayEntry>({})
  React.useEffect(() => {
    if (!mounted || !safeOpen) return
    return registerOverlay(overlayEntryRef.current)
  }, [mounted, safeOpen])

  // keyboard Escape support
  React.useEffect(() => {
    if (!mounted) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        if (!isTopOverlay(overlayEntryRef.current)) return
        // An inner control (e.g. the quantity editor) already used this Escape.
        if (e.defaultPrevented || wasEscapeConsumed()) return
        // Modals below close on keyup: this key press is already used.
        markEscapeConsumed()
        try {
          handleClose()
        } catch (err) {
          // eslint-disable-next-line no-console
          console.error('LateralModal: error in handleClose callback', err)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mounted, handleClose])

  if (!mounted) return null

  const dirClass = (() => {
    switch (safeDirection) {
      case 'left':
        return styles['modal--left']
      case 'top':
        return styles['modal--top']
      case 'bottom':
        return styles['modal--bottom']
      case 'right':
      default:
        return styles['modal--right']
    }
  })()

  const stageClass = (() => {
    switch (stage) {
      case 'entering':
        return styles['modal--entering']
      case 'entered':
        return styles['modal--entered']
      case 'exiting':
        return styles['modal--exiting']
      default:
        return ''
    }
  })()

  const resizable = resize !== undefined && (safeDirection === 'left' || safeDirection === 'right')
  const transitionStyle: React.CSSProperties = {
    // Con resize, el ancho también se anima (expandir/contraer); durante el arrastre lo desactiva el CSS.
    transition: resizable
      ? `transform ${duration}ms cubic-bezier(.22,.9,.2,1), width 200ms cubic-bezier(.22,.9,.2,1)`
      : `transform ${duration}ms cubic-bezier(.22,.9,.2,1)`,
    ...style,
    height: style.height ?? 'calc(100vh - 85px)'
  }

  return (
    <Portal>
      {/* overlay + modal inside same portal to avoid stacking/context issues */}
      <Overline
        show={safeOpen}
        bgColor={getGlobalStyle('--color-background-overline')}
        zIndex={overlayZIndex ?? getGlobalStyle('--z-index-high')}
        onClick={handleClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-hidden={!safeOpen}
        className={`${styles.modal} ${dirClass} ${stageClass} ${className}`.trim()}
        style={transitionStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {resizable && <ResizeHandle {...resize} side={safeDirection === 'right' ? 'right' : 'left'} />}
        {children ?? null}
      </div>
    </Portal>
  )
}

export default LateralModal
