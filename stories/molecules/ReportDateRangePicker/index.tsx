'use client'

import { format, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FC } from 'react'
import { DateRange, type Range } from 'react-date-range'
import 'react-date-range/dist/styles.css'
import 'react-date-range/dist/theme/default.css'

import { getGlobalStyle } from '../../../helpers'
import { Icon, Text } from '../../atoms'
import styles from './styles.module.css'
import { useDateFormatter } from '../../../hooks/useDateFormatter'

/** Identifier for a date-range preset. */
export type ReportDatePresetKey =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last15'
  | 'last30'
  | 'thisWeek'
  | 'lastWeek'
  | 'thisMonth'
  | 'lastMonth'
  | 'last3Months'
  | 'last6Months'
  | 'thisYear'
  | 'lastYear'
  | 'custom'

/** A resolved date range using inclusive local calendar dates. */
export interface ReportDateRangeValue {
  startDate: Date
  endDate: Date
  preset: ReportDatePresetKey
}

export interface ReportDateRangePickerProps {
  /**
   * Controlled date range. `null` means "no date filter": the trigger shows `emptyLabel`
   * and the calendar starts at today when opened.
   */
  value: ReportDateRangeValue | null
  /** Called only after the user confirms the selection. */
  onChange: (value: ReportDateRangeValue) => void
  /**
   * Enables the "no date filter" choice: an extra option at the top of the presets.
   * Called when the user applies it.
   */
  onClear?: () => void
  /** Text for the empty value and its option. Default "Todas las fechas". */
  emptyLabel?: string
  /** Earliest selectable calendar date. */
  minDate?: Date
  /** Latest selectable calendar date. Defaults to today. */
  maxDate?: Date
  /** Optional validation message displayed below the trigger. */
  error?: string
  /** Prevents opening and changing the picker. */
  disabled?: boolean
  /** Optional field label. */
  label?: string
  /**
   * `compact`: single-line trigger (44 px, same as compact selects and inputs) for toolbars and card headers; the
   * preset is shown as a muted suffix. Default `default`.
   */
  density?: 'default' | 'compact'
}

interface PresetDef {
  key: ReportDatePresetKey
  label: string
}

const PRESETS: PresetDef[] = [
  { key: 'today', label: 'Hoy' },
  { key: 'yesterday', label: 'Ayer' },
  { key: 'last7', label: 'Últimos 7 días' },
  { key: 'last15', label: 'Últimos 15 días' },
  { key: 'last30', label: 'Últimos 30 días' },
  { key: 'thisWeek', label: 'Esta semana' },
  { key: 'lastWeek', label: 'Semana anterior' },
  { key: 'thisMonth', label: 'Este mes' },
  { key: 'lastMonth', label: 'Mes anterior' },
  { key: 'last3Months', label: 'Últimos 3 meses' },
  { key: 'last6Months', label: 'Últimos 6 meses' },
  { key: 'thisYear', label: 'Este año' },
  { key: 'lastYear', label: 'Año anterior' },
  { key: 'custom', label: 'Personalizado' }
]

const PRESET_LABELS = PRESETS.reduce<Record<ReportDatePresetKey, string>>(
  (labels, preset) => {
    labels[preset.key] = preset.label
    return labels
  },
  {}
)

/**
 * Human label of a preset ("Este mes", "Últimos 3 meses"…), the same one the picker shows.
 *
 * @param preset - Preset identifier.
 * @returns The label; "Personalizado" for an unknown key.
 */
export const reportPresetLabel = (preset: ReportDatePresetKey): string => PRESETS.find((item) => item.key === preset)?.label ?? 'Personalizado'

/** Returns true when the provided value is a valid JavaScript Date. */
const isValidDate = (value: unknown): value is Date =>
  value instanceof Date && Number.isFinite(value.getTime())

/** Removes the time portion while preserving the local calendar date. */
const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())

/** Adds calendar days without relying on fixed millisecond durations. */
const addDays = (date: Date, amount: number): Date => {
  const result = startOfDay(date)
  result.setDate(result.getDate() + amount)
  return result
}

/** Returns the Monday that starts the date's local calendar week. */
const startOfWeekMonday = (date: Date): Date => {
  const dayOffset = (date.getDay() + 6) % 7
  return addDays(date, -dayOffset)
}

/**
 * Resolves a preset into an inclusive local calendar range.
 *
 * @param preset - Preset identifier to resolve.
 * @param referenceDate - Date used as the current day; defaults to now.
 * @returns The resolved start and end dates.
 */
export const resolvePreset = (
  preset: ReportDatePresetKey,
  referenceDate: Date = new Date()
): Pick<ReportDateRangeValue, 'startDate' | 'endDate'> => {
  const today = startOfDay(isValidDate(referenceDate) ? referenceDate : new Date())

  switch (preset) {
    case 'today':
      return { startDate: today, endDate: today }
    case 'yesterday': {
      const yesterday = addDays(today, -1)
      return { startDate: yesterday, endDate: yesterday }
    }
    case 'last7':
      return { startDate: addDays(today, -6), endDate: today }
    case 'last15':
      return { startDate: addDays(today, -14), endDate: today }
    case 'last30':
      return { startDate: addDays(today, -29), endDate: today }
    case 'thisWeek':
      return { startDate: startOfWeekMonday(today), endDate: today }
    case 'lastWeek': {
      const startDate = addDays(startOfWeekMonday(today), -7)
      return { startDate, endDate: addDays(startDate, 6) }
    }
    case 'thisMonth':
      return {
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        endDate: today
      }
    case 'lastMonth': {
      const startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const endDate = new Date(today.getFullYear(), today.getMonth(), 0)
      return { startDate, endDate }
    }
    case 'last3Months':
      return { startDate: startOfDay(subMonths(today, 3)), endDate: today }
    case 'last6Months':
      return { startDate: startOfDay(subMonths(today, 6)), endDate: today }
    case 'thisYear':
      return { startDate: new Date(today.getFullYear(), 0, 1), endDate: today }
    case 'lastYear':
      return {
        startDate: new Date(today.getFullYear() - 1, 0, 1),
        endDate: new Date(today.getFullYear() - 1, 11, 31)
      }
    case 'custom':
    default:
      return { startDate: addDays(today, -29), endDate: today }
  }
}

/**
 * Named preset that resolves exactly to the given range today (e.g. a single day equal to
 * today is "today"), so a range stored only as dates can show its friendly name.
 *
 * @param range - Inclusive local calendar range.
 * @param referenceDate - Date used as the current day; defaults to now.
 * @returns The first matching preset, or "custom".
 */
export const inferReportPreset = (
  range: Pick<ReportDateRangeValue, 'startDate' | 'endDate'>,
  referenceDate: Date = new Date()
): ReportDatePresetKey => {
  if (!isValidDate(range.startDate) || !isValidDate(range.endDate)) return 'custom'
  const start = startOfDay(range.startDate).getTime()
  const end = startOfDay(range.endDate).getTime()
  const match = PRESETS.find((preset) => {
    if (preset.key === 'custom') return false
    const resolved = resolvePreset(preset.key, referenceDate)
    return resolved.startDate.getTime() === start && resolved.endDate.getTime() === end
  })
  return match?.key ?? 'custom'
}

/**
 * Normalizes values received from controlled props to safe local calendar dates.
 * Invalid or reversed ranges fall back to a valid 30-day range.
 */
const normalizeValue = (value: ReportDateRangeValue): ReportDateRangeValue => {
  const fallback = resolvePreset('last30')
  const startDate = isValidDate(value?.startDate)
    ? startOfDay(value.startDate)
    : fallback.startDate
  const endDate = isValidDate(value?.endDate)
    ? startOfDay(value.endDate)
    : fallback.endDate
  const isKnownPreset = PRESETS.some((preset) => preset.key === value?.preset)

  if (startDate > endDate) {
    return {
      startDate: endDate,
      endDate: startDate,
      preset: isKnownPreset ? value.preset : 'custom'
    }
  }

  return {
    startDate,
    endDate,
    preset: isKnownPreset ? value.preset : 'custom'
  }
}

/**
 * Intersects a range with the selectable date bounds.
 * Returns null when the range does not overlap the allowed interval.
 */
const fitRangeToBounds = (
  range: Pick<ReportDateRangeValue, 'startDate' | 'endDate'>,
  minDate?: Date,
  maxDate?: Date
): Pick<ReportDateRangeValue, 'startDate' | 'endDate'> | null => {
  let startDate = startOfDay(range.startDate)
  let endDate = startOfDay(range.endDate)

  if (minDate != null && endDate < minDate) return null
  if (maxDate != null && startDate > maxDate) return null

  if (minDate != null && startDate < minDate) startDate = minDate
  if (maxDate != null && endDate > maxDate) endDate = maxDate

  return startDate <= endDate ? { startDate, endDate } : null
}

/** Reusable date-range selector with presets and a staged custom calendar range. */
const POPOVER_MAX_WIDTH = 760
const POPOVER_VIEWPORT_MARGIN = 12

/**
 * Horizontal offset (px, relative to the trigger wrapper) that keeps the popover fully
 * visible. 0 when it already fits; negative when it must shift left.
 * Mirrors the CSS width: min(760px, 100vw - 24px).
 */
export const resolvePopoverLeft = (wrapperLeft: number, viewportWidth: number): number => {
  const width = Math.min(POPOVER_MAX_WIDTH, viewportWidth - POPOVER_VIEWPORT_MARGIN * 2)
  const overflow = wrapperLeft + width - (viewportWidth - POPOVER_VIEWPORT_MARGIN)
  if (overflow <= 0) return 0
  // Never shift past the left margin of the viewport.
  return -Math.min(overflow, Math.max(wrapperLeft - POPOVER_VIEWPORT_MARGIN, 0))
}

const POPOVER_TRIGGER_GAP = 10
const POPOVER_MIN_HEIGHT = 320

/**
 * Max height (px) so the popover ends inside the viewport when opened below the trigger.
 * Never below a usable minimum: on very short viewports the page scrolls instead.
 */
export const resolvePopoverMaxHeight = (wrapperBottom: number, viewportHeight: number): number =>
  Math.max(viewportHeight - wrapperBottom - POPOVER_TRIGGER_GAP - POPOVER_VIEWPORT_MARGIN, POPOVER_MIN_HEIGHT)

type PopoverStyle = CSSProperties & Partial<Record<'--popover-left' | '--popover-max-height', string>>

interface PopoverPlacement {
  left: number
  maxHeight: number | null
}

export const ReportDateRangePicker: FC<ReportDateRangePickerProps> = ({
  value,
  onChange,
  minDate,
  maxDate,
  error,
  disabled = false,
  label = 'Periodo',
  density = 'default',
  onClear,
  emptyLabel = 'Todas las fechas'
}) => {
  const isEmpty = value == null
  const [open, setOpen] = useState(false)
  const [draftValue, setDraftValue] = useState<ReportDateRangeValue>(() => normalizeValue(value ?? { ...resolvePreset('today'), preset: 'today' }))
  // Staged "no date filter" choice; only meaningful when `onClear` is provided.
  const [draftEmpty, setDraftEmpty] = useState(isEmpty)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [popoverPlacement, setPopoverPlacement] = useState<PopoverPlacement>({ left: 0, maxHeight: null })
  // Read only by the desktop layout; the small-screen layout is a centered sheet.
  const popoverStyle: PopoverStyle = {
    '--popover-left': `${popoverPlacement.left}px`,
    ...(popoverPlacement.maxHeight !== null
      ? { '--popover-max-height': `${popoverPlacement.maxHeight}px` }
      : {})
  }

  // Keep the popover inside the viewport: it is anchored to the trigger's left edge, so a
  // trigger placed near the right side would push it off-screen.
  useLayoutEffect(() => {
    if (!open) return undefined
    const place = (): void => {
      const wrapper = containerRef.current?.getBoundingClientRect()
      if (wrapper === undefined) return
      setPopoverPlacement({
        left: resolvePopoverLeft(wrapper.left, window.innerWidth),
        maxHeight: resolvePopoverMaxHeight(wrapper.bottom, window.innerHeight)
      })
    }
    place()
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('resize', place) }
  }, [open])
  const dialogId = useId()
  const dialogTitleId = useId()
  const presetListId = useId()

  const normalizedValue = useMemo(
    () => normalizeValue(value ?? { ...resolvePreset('today'), preset: 'today' }),
    [value]
  )
  const normalizedMinDate = useMemo(
    () => (isValidDate(minDate) ? startOfDay(minDate) : undefined),
    [minDate]
  )
  const normalizedMaxDate = useMemo(
    () => (isValidDate(maxDate) ? startOfDay(maxDate) : startOfDay(new Date())),
    [maxDate]
  )

  const hasInvalidBounds =
    normalizedMinDate != null && normalizedMinDate > normalizedMaxDate
  const canInteract = !disabled && !hasInvalidBounds
  const displayError = error?.trim() || (
    hasInvalidBounds ? 'El rango de fechas permitido no es válido.' : ''
  )

  const isRangeValid = useCallback((range: ReportDateRangeValue): boolean => {
    if (!isValidDate(range.startDate) || !isValidDate(range.endDate)) return false
    if (range.startDate > range.endDate) return false
    if (normalizedMinDate != null && range.startDate < normalizedMinDate) return false
    if (normalizedMaxDate != null && range.endDate > normalizedMaxDate) return false
    return true
  }, [normalizedMaxDate, normalizedMinDate])

  const ranges: Range[] = useMemo(
    () => [{
      startDate: draftValue.startDate,
      endDate: draftValue.endDate,
      key: 'selection'
    }],
    [draftValue.startDate, draftValue.endDate]
  )

  // Calendar days picked locally: format the local YYYY-MM-DD with the store pattern.
  const { formatDate } = useDateFormatter()
  // A single day is shown once instead of "19/12/2026 — 19/12/2026".
  const formatRange = useCallback((startDate: Date, endDate: Date): string => {
    const start = formatDate(format(startDate, 'yyyy-MM-dd'))
    const end = formatDate(format(endDate, 'yyyy-MM-dd'))
    return start === end ? start : `${start} — ${end}`
  }, [formatDate])
  const rangeLabel = useMemo(
    () => (isEmpty ? emptyLabel : formatRange(normalizedValue.startDate, normalizedValue.endDate)),
    [emptyLabel, formatRange, isEmpty, normalizedValue.startDate, normalizedValue.endDate]
  )
  const draftRangeLabel = useMemo(
    () => (onClear != null && draftEmpty ? emptyLabel : formatRange(draftValue.startDate, draftValue.endDate)),
    [draftEmpty, draftValue.startDate, draftValue.endDate, emptyLabel, formatRange, onClear]
  )

  const closePicker = useCallback((restoreFocus = false): void => {
    setOpen(false)
    if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus())
  }, [])

  const cancelSelection = useCallback((): void => {
    setDraftValue(normalizedValue)
    setDraftEmpty(isEmpty)
    closePicker(true)
  }, [closePicker, isEmpty, normalizedValue])

  const openPicker = (): void => {
    if (!canInteract) return
    setDraftValue(normalizedValue)
    setDraftEmpty(isEmpty)
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (
        target instanceof Node &&
        containerRef.current != null &&
        !containerRef.current.contains(target)
      ) {
        closePicker()
      }
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') cancelSelection()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [cancelSelection, closePicker, open])

  const isPresetAvailable = (preset: ReportDatePresetKey): boolean => {
    if (preset === 'custom') return true
    return fitRangeToBounds(
      resolvePreset(preset),
      normalizedMinDate,
      normalizedMaxDate
    ) != null
  }

  const handlePreset = (preset: ReportDatePresetKey): void => {
    if (!canInteract) return
    setDraftEmpty(false)

    if (preset === 'custom') {
      setDraftValue((current) => ({ ...current, preset: 'custom' }))
      return
    }

    const resolvedRange = fitRangeToBounds(
      resolvePreset(preset),
      normalizedMinDate,
      normalizedMaxDate
    )

    if (resolvedRange == null) return

    setDraftValue({ ...resolvedRange, preset })
  }

  const handleCalendar = (rangesByKey: Record<string, Range>): void => {
    const selection = rangesByKey.selection
    if (selection == null) return

    const selectedStart = isValidDate(selection.startDate)
      ? startOfDay(selection.startDate)
      : draftValue.startDate
    const selectedEnd = isValidDate(selection.endDate)
      ? startOfDay(selection.endDate)
      : selectedStart
    const startDate = selectedStart <= selectedEnd ? selectedStart : selectedEnd
    const endDate = selectedStart <= selectedEnd ? selectedEnd : selectedStart

    setDraftEmpty(false)
    setDraftValue({ startDate, endDate, preset: 'custom' })
  }

  const applySelection = (): void => {
    if (!canInteract) return
    if (onClear != null && draftEmpty) {
      onClear()
      closePicker(true)
      return
    }
    if (!isRangeValid(draftValue)) return
    onChange({
      startDate: startOfDay(draftValue.startDate),
      endDate: startOfDay(draftValue.endDate),
      preset: draftValue.preset
    })
    closePicker(true)
  }

  // Ranges stored only as dates ("custom") still show their name when they match a preset.
  const shownPreset = normalizedValue.preset === 'custom' ? inferReportPreset(normalizedValue) : normalizedValue.preset
  const presetLabel = isEmpty ? '' : PRESET_LABELS[shownPreset] ?? 'Personalizado'
  const isApplyDisabled = !(onClear != null && draftEmpty) && !isRangeValid(draftValue)

  return (
    <div className={styles.wrapper} data-density={density} ref={containerRef}>
      {label != null && label !== '' && (
        <Text
          as='span'
          className={styles.label}
          font='semibold'
          weight={600}
          customSize='0.875rem'
          customColor='var(--color-text-black)'
        >
          {label}
        </Text>
      )}

      <button
        ref={triggerRef}
        type='button'
        className={`${styles.trigger} ${density === 'compact' ? styles.triggerCompact : ''} ${open ? styles.triggerOpen : ''} ${displayError ? styles.triggerError : ''}`}
        data-density={density}
        onClick={open ? cancelSelection : openPicker}
        disabled={!canInteract}
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={`${label || 'Periodo'}: ${rangeLabel}. ${open ? 'Cerrar selector' : 'Cambiar periodo'}`}
      >
        <span className={styles.calendarIcon} aria-hidden='true'>
          <Icon
            icon='IconCalendar'
            color='var(--color-icons-primary)'
            size={density === 'compact' ? 15 : 19}
          />
        </span>

        <span className={styles.triggerContent}>
          <Text
            as='span'
            className={styles.triggerRange}
            customSize='0.875rem'
            customColor='var(--color-text-black)'
            font='semibold'
            weight={600}
            truncate
          >
            {rangeLabel}
          </Text>
          {presetLabel !== '' && (
            <Text
              as='span'
              className={styles.triggerPreset}
              customSize='0.75rem'
              customColor='var(--color-text-gray-light)'
            >
              {presetLabel}
            </Text>
          )}
        </span>

        <span className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} aria-hidden='true'>
          <Icon icon='IconArrowBottom' color='var(--color-icons-gray)' size={16} />
        </span>
      </button>

      {displayError !== '' && (
        <Text
          as='span'
          className={styles.error}
          customSize='0.75rem'
          customColor='var(--color-text-error)'
          role='alert'
        >
          {displayError}
        </Text>
      )}

      {open && (
        <>
          <button
            type='button'
            className={styles.backdrop}
            aria-label='Cerrar selector de fechas'
            onClick={cancelSelection}
            tabIndex={-1}
          />

          <section
            id={dialogId}
            className={styles.popover}
            style={popoverStyle}
            role='dialog'
            aria-modal='false'
            aria-labelledby={dialogTitleId}
          >
            <header className={styles.popoverHeader}>
              <div className={styles.headerCopy}>
                <Text
                  as='h3'
                  id={dialogTitleId}
                  className={styles.popoverTitle}
                  customSize='1rem'
                  customColor='var(--color-text-black)'
                  font='bold'
                  weight={700}
                >
                  Selecciona un periodo
                </Text>
                <Text
                  as='p'
                  className={styles.popoverDescription}
                  customSize='0.75rem'
                  customColor='var(--color-text-gray-light)'
                >
                  Elige un rango rápido o define las fechas en el calendario.
                </Text>
              </div>
              <button
                type='button'
                className={styles.closeButton}
                onClick={cancelSelection}
                aria-label='Cerrar selector'
              >
                <Icon icon='IconClose' color='var(--color-icons-gray)' size={16} />
              </button>
            </header>

            <div className={styles.popoverContent}>
              <aside className={styles.presetsPanel} aria-labelledby={presetListId}>
                <Text
                  as='span'
                  id={presetListId}
                  className={styles.sectionLabel}
                  customSize='0.6875rem'
                  customColor='var(--color-text-gray-light)'
                  font='bold'
                  weight={700}
                >
                  PERIODOS RÁPIDOS
                </Text>

                <div className={styles.presets}>
                  {onClear != null && (
                    <button
                      type='button'
                      className={`${styles.presetButton} ${draftEmpty ? styles.presetActive : ''}`}
                      onClick={() => setDraftEmpty(true)}
                      aria-pressed={draftEmpty}
                    >
                      <span className={styles.presetLabel}>{emptyLabel}</span>
                      {draftEmpty && (
                        <span className={styles.presetIndicator} aria-hidden='true'>
                          <Icon icon='MiniCheck' color='var(--color-icons-primary)' size={14} />
                        </span>
                      )}
                    </button>
                  )}
                  {PRESETS.map((preset) => {
                    const active = !(onClear != null && draftEmpty) && draftValue.preset === preset.key
                    const unavailable = !isPresetAvailable(preset.key)

                    return (
                      <button
                        key={preset.key}
                        type='button'
                        className={`${styles.presetButton} ${active ? styles.presetActive : ''}`}
                        onClick={() => handlePreset(preset.key)}
                        disabled={unavailable}
                        aria-pressed={active}
                      >
                        <span className={styles.presetLabel}>{preset.label}</span>
                        {active && (
                          <span className={styles.presetIndicator} aria-hidden='true'>
                            <Icon icon='MiniCheck' color='var(--color-icons-primary)' size={14} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </aside>

              <div className={styles.calendarPanel}>
                <div className={styles.calendarSummary}>
                  <div>
                    <Text
                      as='span'
                      className={styles.sectionLabel}
                      customSize='0.6875rem'
                      customColor='var(--color-text-gray-light)'
                      font='bold'
                      weight={700}
                    >
                      RANGO SELECCIONADO
                    </Text>
                    <Text
                      as='p'
                      className={styles.summaryRange}
                      customSize='0.875rem'
                      customColor='var(--color-text-black)'
                      font='semibold'
                      weight={600}
                    >
                      {draftRangeLabel}
                    </Text>
                  </div>
                  <span className={styles.summaryBadge}>
                    <Icon icon='IconCalendar' color='var(--color-icons-primary)' size={13} />
                    <Text
                      as='span'
                      customSize='0.6875rem'
                      customColor='var(--color-text-primary)'
                      font='semibold'
                      weight={600}
                    >
                      {onClear != null && draftEmpty ? 'Sin filtro' : draftValue.preset === 'custom' ? 'A medida' : PRESET_LABELS[draftValue.preset]}
                    </Text>
                  </span>
                </div>

                <div className={styles.calendar}>
                  <DateRange
                    ranges={ranges}
                    onChange={handleCalendar}
                    rangeColors={[getGlobalStyle('--color-icons-primary') || '#ff0000']}
                    minDate={normalizedMinDate}
                    maxDate={normalizedMaxDate}
                    shownDate={draftValue.startDate}
                    months={2}
                    direction='horizontal'
                    showDateDisplay={false}
                    showMonthAndYearPickers
                    editableDateInputs
                    moveRangeOnFirstSelection={false}
                    locale={es}
                  />
                </div>
              </div>
            </div>

            <footer className={styles.actions}>
              <Text
                as='span'
                className={styles.footerHint}
                customSize='0.75rem'
                customColor='var(--color-text-gray-light)'
              >
                Los cambios se guardan al aplicar.
              </Text>
              <div className={styles.actionButtons}>
                <button
                  type='button'
                  className={styles.cancelButton}
                  onClick={cancelSelection}
                >
                  Cancelar
                </button>
                <button
                  type='button'
                  className={styles.applyButton}
                  onClick={applySelection}
                  disabled={isApplyDisabled}
                >
                  Aplicar periodo
                  <Icon icon='IconArrowRight' color='var(--color-icons-white)' size={15} />
                </button>
              </div>
            </footer>
          </section>
        </>
      )}
    </div>
  )
}

export default ReportDateRangePicker
