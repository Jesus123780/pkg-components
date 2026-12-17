'use client'

import React, { useId, useLayoutEffect, useRef } from 'react'
import { Icon } from '../../atoms'
import styles from './styles.module.css'

export interface OptionsProps {
  active?: boolean | number | string
  children?: React.ReactNode
  handleClick: (index: number) => void
  icon?: React.ReactNode
  /** Non-interactive status or metadata displayed before the chevron. */
  endAdornment?: React.ReactNode
  index?: number | string | boolean
  /** Texto o contenido propio del encabezado (p. ej. título + descripción). Va dentro del botón: solo contenido en línea. */
  label: React.ReactNode
  size?: number
  disabled?: boolean
  motion?: boolean
  className?: string
  hasActiveChild?: boolean
  /** Use navigation for an indented panel with a hierarchy guide. */
  variant?: 'default' | 'ghost' | 'bordered' | 'navigation'
  /** Compact headers retain a full touch target on touch devices. */
  density?: 'default' | 'compact'
  /**
   * Al terminar de abrirse deja de recortar el contenido: necesario si dentro hay listas desplegables
   * (selects, buscadores) que sobresalen del panel. Cerrado o animando sigue recortando.
   */
  overflowVisible?: boolean
}

export const Options: React.FC<OptionsProps> = ({
  active = false, children, handleClick, icon = 'none', endAdornment, index = 0,
  label, size = 16, disabled = false, motion = true, className,
  hasActiveChild = false, variant = 'default', density = 'default', overflowVisible = false
}) => {
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const isOpen = active === true
  const hasChildren = React.Children.toArray(children).length > 0
  const triggerId = `options-trigger-${id}`
  const contentId = `options-content-${id}`

  useLayoutEffect(() => {
    const content = contentRef.current
    if (content == null) return
    if (!isOpen && content.contains(document.activeElement)) {
      buttonRef.current?.focus()
    }
    content.toggleAttribute('inert', !isOpen)
  }, [isOpen, hasChildren])

  const handleToggle = (): void => {
    if (disabled) return
    const parsedIndex = typeof index === 'number' || typeof index === 'string'
      ? Number(index)
      : 0
    handleClick(Number.isFinite(parsedIndex) ? parsedIndex : 0)
  }

  return (
    <div
      className={[styles.optionMenu, className].filter(Boolean).join(' ')}
      data-state={isOpen ? 'open' : 'closed'}
      data-disabled={disabled}
      data-active-child={hasActiveChild}
      data-motion={motion}
      data-variant={variant}
      data-density={density}
      data-overflow={overflowVisible ? 'visible' : undefined}
    >
      <button ref={buttonRef} id={triggerId} type='button' className={styles.row}
        aria-expanded={hasChildren ? isOpen : undefined}
        aria-controls={hasChildren ? contentId : undefined}
        disabled={disabled} onClick={handleToggle}>
        <span className={styles.rowContent}>
          {icon !== 'none' && icon != null && (
            <span className={styles.iconContainer} aria-hidden='true'>
              {typeof icon === 'string' ? <Icon icon={icon} width={18} height={18} size={18} color='currentColor' /> : icon}
            </span>
          )}
          <span className={styles.span}>{label}</span>
        </span>
        {endAdornment != null && <span className={styles.adornment}>{endAdornment}</span>}
        {hasChildren && (
          <span className={styles.containerBurger} aria-hidden='true'>
            <Icon icon='IconArrowBottom' size={size} color='currentColor' />
          </span>
        )}
      </button>
      {hasChildren && (
        <div ref={contentRef} id={contentId}
          className={styles.menuContent}
          aria-hidden={!isOpen} aria-labelledby={triggerId} role='group'>
          <div className={styles.menuInner}><div className={styles.menuBody}>{children}</div></div>
        </div>
      )}
    </div>
  )
}
