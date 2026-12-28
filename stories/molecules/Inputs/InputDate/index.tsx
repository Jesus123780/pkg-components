'use client'

import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect
} from 'react'
import { Icon } from '../../../atoms'
import { getGlobalStyle } from '../../../../helpers'
import styles from './styles.module.css'
import { useDateFormatter } from '../../../../hooks/useDateFormatter'
import { toDayKey } from '../../../../utils/calendarDate'
import { markEscapeConsumed } from '../../../../utils/overlayStack'
import { Calendar, type CalendarRange } from '../../Calendar'

interface InputDateProps {
  /** Nombre accesible cuando no hay `label` visible (p. ej. una celda de tabla: «Fecha de vencimiento de Leche»). */
  ariaLabel?: string
  date?: Date | null
  id?: string
  keySelection?: string
  label?: string
  maxDate?: Date
  minDate?: Date
  placeholder?: string
  style?: React.CSSProperties
  value?: Date | null
  withRange?: boolean
  /** Float above scroll containers. In browsers without popovers, expand in the layout. */
  floating?: boolean
  disabled?: boolean
  /**
   * `outside` (por defecto) dibuja la etiqueta sobre la caja, fuera del flujo. `inside` la apila con la fecha
   * dentro de la caja, con la altura, el borde y los estados de `NewSelect`.
   */
  labelPlacement?: 'outside' | 'inside'
  showClearButton?: boolean
  onChange: (date: Date) => void
  onCleanValue?: () => void
  onSelect?: (ranges: CalendarRange[]) => void
}

export const InputDate: React.FC<InputDateProps> = ({
  id = 'input-date',
  ariaLabel,
  placeholder,
  value,
  label,
  date = null,
  style,
  showClearButton = false,
  minDate,
  maxDate,
  withRange = false,
  floating = false,
  disabled = false,
  labelPlacement = 'outside',
  onChange = () => { },
  onCleanValue = () => { }
}) => {
  const { formatDate, settings } = useDateFormatter()
  const [open, setOpen] = useState<boolean>(false)
  const componentRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const handleOpen = (): void => {
    if (disabled) return
    setOpen(!open)
  }

  const [selectionRange, setSelectionRange] = useState<CalendarRange>(() => ({ startDate: new Date(), endDate: new Date() }))
  const handleSelect = (range: CalendarRange): void => {
    setSelectionRange(range)
    onChange(range.startDate)
  }

  const onChangeCalendar = (date: Date): void => {
    if (floating) {
      setOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    }
    onChange(date)
  }

  useLayoutEffect(() => {
    const anchor = triggerRef.current
    const panel = panelRef.current
    if (!floating || !open || anchor === null || panel === null || typeof panel.showPopover !== 'function') return

    // The top layer keeps the calendar outside scroll clipping and inside the modal's focus scope.
    panel.setAttribute('popover', 'manual')
    panel.showPopover()

    const place = (): void => {
      const gap = 8
      const margin = 12
      const bounds = anchor.getBoundingClientRect()
      const viewport = window.visualViewport
      const top = (viewport?.offsetTop ?? 0) + margin
      const bottom = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - margin
      const left = (viewport?.offsetLeft ?? 0) + margin
      const right = (viewport?.offsetLeft ?? 0) + (viewport?.width ?? window.innerWidth) - margin
      const width = Math.min(340, Math.max(0, right - left))
      panel.style.width = `${width}px`
      const height = panel.scrollHeight
      const below = Math.max(0, bottom - bounds.bottom - gap)
      const above = Math.max(0, bounds.top - top - gap)
      const flip = below < height && above > below
      panel.style.maxHeight = `${flip ? above : below}px`
      panel.style.top = `${Math.max(top, flip ? bounds.top - gap - Math.min(height, above) : bounds.bottom + gap)}px`
      panel.style.left = `${Math.min(Math.max(left, bounds.right - width), right - width)}px`
    }

    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    window.visualViewport?.addEventListener('resize', place)
    window.visualViewport?.addEventListener('scroll', place)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      window.visualViewport?.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('scroll', place)
      if (panel.matches(':popover-open')) panel.hidePopover()
      panel.removeAttribute('popover')
      panel.removeAttribute('style')
    }
  }, [floating, open])

  // Function to handle clicks outside the component
  const handleClickOutside = (event: MouseEvent): void => {
    if ((componentRef.current != null) && !componentRef.current.contains(event.target as Node)) {
      setOpen(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const handleEscape = (event: KeyboardEvent): void => {
      if (!floating || event.key !== 'Escape') return
      event.preventDefault()
      markEscapeConsumed()
      setOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [floating, open])

  const formattedDate = formatDate(toDayKey(date))
  const inside = labelPlacement === 'inside'
  const fieldLabel = label ?? ''
  const emptyText = placeholder ?? ''
  const placeholderText = emptyText === '' ? 'Seleccionar fecha' : emptyText

  return (
    <div
      ref={componentRef}
      style={{
        position: 'relative',
        width: style?.width ?? 'min-content',
        minWidth: 0
      }}>
      <div className={inside ? `${styles.field} ${styles.inside}` : styles.field}>
        <div
          className={styles.container}
          ref={triggerRef}
          style={style}
          onClick={handleOpen}
          onKeyDown={event => {
            if (disabled || event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
            event.preventDefault()
            handleOpen()
          }}
          role='button'
          tabIndex={disabled ? -1 : 0}
          aria-haspopup='dialog'
          aria-expanded={open}
          aria-controls={floating && open ? `calendar-${id}` : undefined}
          aria-describedby={`input-date_value_${id}`}
          id={`input-date_button_${id}`}
          aria-disabled={disabled}
          aria-label={ariaLabel ?? (fieldLabel === '' ? placeholderText : fieldLabel)}
        >
          {inside
            ? <>
              <span className={styles.content}>
                {fieldLabel !== '' && (
                  <label className={styles.inside_label} id={`input-date_id_${id}`}>{fieldLabel}</label>
                )}
                <span className={styles.inside_value} data-empty={formattedDate === ''} id={`input-date_value_${id}`}>
                  {formattedDate === '' ? placeholderText : formattedDate}
                </span>
              </span>
              <span className={styles.calendar_icon} data-selected={date !== null} aria-hidden='true'>
                <Icon color='currentColor' icon='IconCalendar' size={18} />
              </span>
            </>
            : <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              width: '100%',
              alignItems: 'center'
            }}>
              <label id={`input-date_id_${id}`} style={{
                color: getGlobalStyle('--color-neutral-gray-dark')
              }}>
                {label ?? placeholder}
              </label>

              <span id={`input-date_value_${id}`} className={styles.text_date}>
                {formattedDate === '' ? placeholderText : formattedDate}
              </span>
              <Icon
                color={getGlobalStyle(date !== null ? '--color-icons-primary' : '--color-icons-black')}
                icon='IconCalendar'
              />
            </div>}
        </div>
        {showClearButton && (
          <button
            aria-label={fieldLabel === '' ? 'Quitar fecha' : `Quitar ${fieldLabel.toLowerCase()}`}
            className={styles.clear}
            disabled={disabled}
            type='button'
            onClick={() => {
              if (floating) {
                setOpen(false)
                triggerRef.current?.focus({ preventScroll: true })
              }
              onCleanValue()
            }}
          >
            {inside
              ? <Icon color='currentColor' icon='IconX' size={16} />
              : <Icon color={getGlobalStyle('--color-icons-black')} icon='IconCancel' />}
          </button>
        )}
      </div>
      {open && <div
        aria-label={floating ? 'Calendario' : undefined}
        className={`${styles.input_date} ${floating ? styles.floating : ''}`}
        id={floating ? `calendar-${id}` : undefined}
        ref={panelRef}
        role={floating ? 'dialog' : undefined}
      >
        {withRange
          ? <>
            <p className={styles.range_summary}>
              {formatDate(toDayKey(selectionRange.startDate))} — {formatDate(toDayKey(selectionRange.endDate))}
            </p>
            <Calendar
              fixedHeight
              locale={settings.locale}
              maxDate={maxDate}
              minDate={minDate}
              mode='range'
              onChange={handleSelect}
              value={selectionRange}
            />
          </>
          : <Calendar
            fixedHeight
            locale={settings.locale}
            maxDate={maxDate}
            minDate={minDate}
            onChange={onChangeCalendar}
            value={value}
          />}
      </div>}
    </div>
  )
}
