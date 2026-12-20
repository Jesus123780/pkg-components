'use client'

import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect
} from 'react'
import { DateRange, type Range, Calendar } from 'react-date-range'
import 'react-date-range/dist/styles.css'
import 'react-date-range/dist/theme/default.css'
import { Icon } from '../../../atoms'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { getGlobalStyle } from '../../../../helpers'
import styles from './styles.module.css'
import { useDateFormatter } from '../../../../hooks/useDateFormatter'
import { markEscapeConsumed } from '../../../../utils/overlayStack'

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
  showClearButton?: boolean
  onChange: (date: Date) => void
  onCleanValue?: () => void
  onSelect?: (ranges: Range[]) => void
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
  keySelection,
  minDate,
  maxDate,
  withRange = false,
  floating = false,
  disabled = false,
  onChange = () => { },
  onCleanValue = () => { }
}) => {
  const { formatDate, settings } = useDateFormatter()
  const locale = settings.locale.toLowerCase().startsWith('es') ? es : undefined
  const [open, setOpen] = useState<boolean>(false)
  const componentRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const handleOpen = (): void => {
    if (disabled) return
    setOpen(!open)
  }

  const [selectionRange, setSelectionRange] = useState({
    startDate: new Date(),
    endDate: new Date(),
    key: keySelection ?? 'selection'
  })
  const handleSelect = (ranges: Record<string, Range>): void => {
    const selection = ranges[selectionRange.key]
    if (selection?.startDate == null || selection.endDate == null) return
    setSelectionRange({ startDate: selection.startDate, endDate: selection.endDate, key: selectionRange.key })
    onChange(selection.startDate)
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

  const formattedDate = date === null ? '' : formatDate(format(date, 'yyyy-MM-dd'))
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
      <div className={styles.field}>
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
          aria-disabled={disabled}
          aria-label={ariaLabel ?? (fieldLabel === '' ? placeholderText : fieldLabel)}
        >
          <div style={{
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
          </div>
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
            <Icon color={getGlobalStyle('--color-icons-black')} icon='IconCancel' />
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
        {!withRange &&
          <Calendar
            dateDisplayFormat='dd MMM yyyy'
            date={value ?? undefined}
            minDate={minDate}
            maxDate={maxDate}
            fixedHeight
            locale={locale}
            color={getGlobalStyle('--color-icons-primary')}
            onChange={onChangeCalendar}
          />
        }
        {withRange &&
          <DateRange
            ranges={[selectionRange]}
            onChange={handleSelect}
            locale={locale}
            rangeColors={[getGlobalStyle('--color-icons-primary')]}
            minDate={minDate}
            maxDate={maxDate}
            editableDateInputs={false}
            direction='vertical'
          />
        }
      </div>}
    </div>
  )
}
