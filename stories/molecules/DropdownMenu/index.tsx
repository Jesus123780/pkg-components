import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../atoms'
import { getGlobalStyle } from '../../../helpers'
import { markEscapeConsumed } from '../../../utils/overlayStack'
import styles from './styles.module.css'

export interface Option {
  icon?: string
  optionName: string
  action?: () => void
  disabled?: boolean
  shortcut?: string
  separatorBefore?: boolean
  destructive?: boolean
  /** Opción de una selección única: se anuncia como `menuitemradio` y muestra una marca. */
  checked?: boolean
}

interface DropdownMenuProps {
  options?: Option[]
  show: boolean
  position?: { x: number, y: number }
  onClose?: () => void
  /** Accessible name of the menu. */
  ariaLabel?: string
  /** Optional heading shown above the options (not focusable). */
  heading?: string
  /** Capa del menú; por defecto la del estilo (9999). Úsalo cuando se abre sobre un modal de capa mayor. */
  zIndex?: number | string
}

/** Opciones habilitadas (el `:not` se repite: en una lista de selectores solo afecta al suyo). */
const ENABLED_ITEMS = '[role="menuitem"]:not([aria-disabled="true"]), [role="menuitemradio"]:not([aria-disabled="true"])'

/** El menú se abrió con teclado: el foco visible estaba en el botón que lo abre. */
const openedWithKeyboard = (): boolean => {
  try {
    return document.activeElement?.matches(':focus-visible') === true
  } catch {
    return false
  }
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  options = [],
  show,
  position,
  onClose,
  ariaLabel = 'Context menu',
  heading,
  zIndex
}) => {
  const menuRef = useRef<HTMLDivElement>(null)
  const [keyboard, setKeyboard] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0 })

  // Place inside the viewport before paint (no visible jump): flip left/up when it would overflow.
  useLayoutEffect(() => {
    if (!show || !position) return
    const menu = menuRef.current
    if (!menu) return
    const place = (): void => {
      const margin = 8
      const { innerWidth, innerHeight } = window
      const { offsetWidth: width, offsetHeight: height } = menu
      const left = Math.min(Math.max(margin, position.x + width > innerWidth - margin ? position.x - width : position.x), innerWidth - width - margin)
      const top = position.y + height > innerHeight - margin
        ? Math.max(margin, Math.min(position.y - height, innerHeight - height - margin))
        : position.y
      setCoords({ top, left })
    }
    place()
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('resize', place) }
  }, [show, position])

  // The anchor moves with scroll: close instead of leaving the menu floating in the wrong place.
  useEffect(() => {
    if (!show) return
    const onScroll = (event: Event): void => {
      if (menuRef.current?.contains(event.target as Node) === true) return
      onClose?.()
    }
    // A touch keyboard opening or closing only changes the height: keep the menu open.
    const openWidth = window.innerWidth
    const onResize = (): void => { if (window.innerWidth !== openWidth) onClose?.() }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [show, onClose])

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent): void => {
      if (menuRef.current != null && !menuRef.current.contains(e.target as Node)) {
        onClose?.()
      }
    }

    const handleEscape = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      // El menú consume este Escape: un modal debajo no se cierra con la misma pulsación.
      markEscapeConsumed()
      onClose?.()
    }

    if (show) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [show, onClose])

  // Keyboard: focus the first enabled option on open; arrows/Home/End move; Enter/Space run.
  useEffect(() => {
    if (!show) return
    setKeyboard(openedWithKeyboard())
    const checked = menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]:not([aria-disabled="true"])')
    const first = menuRef.current?.querySelector<HTMLElement>(ENABLED_ITEMS)
    ;(checked ?? first)?.focus()
  }, [show])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    setKeyboard(true)
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ENABLED_ITEMS) ?? [])
    if (items.length === 0) return
    const index = items.indexOf(document.activeElement as HTMLElement)
    const go = (next: number): void => { event.preventDefault(); items[(next + items.length) % items.length]?.focus() }
    if (event.key === 'ArrowDown') go(index + 1)
    else if (event.key === 'ArrowUp') go(index - 1)
    else if (event.key === 'Home') go(0)
    else if (event.key === 'End') go(items.length - 1)
    else if (event.key === 'Tab') onClose?.()
  }

  if (!show || typeof document === 'undefined') return null

  // Portal to <body>: a transformed ancestor (swipe/drag wrappers) would otherwise
  // turn position:fixed into an offset relative to that ancestor.
  return createPortal(
    <div
      ref={menuRef}
      className={`${styles.container} ${styles.animate}`}
      style={{ top: coords.top, left: coords.left, ...(zIndex !== undefined ? { zIndex } : {}) }}
      role="menu"
      data-keyboard={keyboard ? true : undefined}
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
    >
      {heading != null && <div className={styles.heading} role="presentation">{heading}</div>}
      {options.map((option, i) => (
        <React.Fragment key={`option_${i}`}>
          {option.separatorBefore === true && <div className={styles.separator} />}
          <div
            role={option.checked === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={option.checked}
            tabIndex={-1}
            aria-disabled={option.disabled === true}
            data-destructive={option.destructive === true ? true : undefined}
            className={`${styles.dropdownItem} ${option.disabled === true ? styles.disabled : ''}`}
            onClick={() => {
              if (option.disabled !== true) {
                option.action?.()
                onClose?.()
              }
            }}
            onKeyDown={event => {
              if ((event.key === 'Enter' || event.key === ' ') && option.disabled !== true) {
                event.preventDefault()
                option.action?.()
                onClose?.()
              }
            }}
          >
            {option.icon && (
              <Icon
                color={option.destructive === true ? 'currentColor' : getGlobalStyle('--color-icons-black')}
                height={20}
                width={20}
                size={20}
                icon={option.icon}
              />
            )}
            <span className={styles.optionText}>{option.optionName}</span>
            {option.checked === true && (
              <span aria-hidden='true' className={styles.check}>
                <Icon color='currentColor' icon='IconMiniCheck' size={16} />
              </span>
            )}
            {option.shortcut && (
              <span className={styles.shortcut}>{option.shortcut}</span>
            )}
          </div>
        </React.Fragment>
      ))}
    </div>,
    document.body
  )
}
