'use client'

import { type FC, type KeyboardEvent, type ReactElement, useEffect, useMemo, useRef, useState } from 'react'

import {
  addDays, addMonths, clampDay, monthsBetween, monthWeeks, startOfDay, startOfMonth, toDayKey
} from '../../../utils/calendarDate'
import styles from './styles.module.css'

export interface CalendarRange {
  startDate: Date
  endDate: Date
}

interface CalendarBaseProps {
  /** Earliest and latest selectable days, both included. */
  minDate?: Date
  maxDate?: Date
  /** Months shown side by side (stacked on small screens). */
  months?: 1 | 2
  /** BCP 47 locale for names; the week starts on Monday in Spanish and on Sunday otherwise. */
  locale?: string
  /** Always six weeks, so the height does not change between months. */
  fixedHeight?: boolean
}

export interface CalendarSingleProps extends CalendarBaseProps {
  mode?: 'single'
  value?: Date | null
  onChange: (date: Date) => void
}

export interface CalendarRangeProps extends CalendarBaseProps {
  mode: 'range'
  value?: CalendarRange | null
  /**
   * Called on every step: the first click sends a one-day range and the second completes it.
   * Dragging the mouse sends the whole range. Dates always come in order.
   */
  onChange: (range: CalendarRange) => void
}

export type CalendarProps = CalendarSingleProps | CalendarRangeProps

type View = 'days' | 'months' | 'years'

/** Years offered when there is no bound on that side. */
const YEARS_BACK = 100
const YEARS_AHEAD = 20

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

const inOrder = (a: Date, b: Date): CalendarRange =>
  a <= b ? { startDate: a, endDate: b } : { startDate: b, endDate: a }

/** Accessible calendar for one day or a range. Works with local calendar days at 00:00. */
export const Calendar: FC<CalendarProps> = (props) => {
  const { minDate, maxDate, months = 1, locale = 'es', fixedHeight = false } = props
  const isRange = props.mode === 'range'
  const selected: CalendarRange | null = useMemo(() => {
    if (props.value == null) return null
    const [start, end] = props.value instanceof Date
      ? [props.value, props.value]
      : [props.value.startDate, props.value.endDate]
    return toDayKey(start) === '' || toDayKey(end) === '' ? null : inOrder(startOfDay(start), startOfDay(end))
  }, [props.value])
  const minKey = toDayKey(minDate)
  const maxKey = toDayKey(maxDate)
  const startKey = toDayKey(selected?.startDate)
  const endKey = toDayKey(selected?.endDate)
  const todayKey = toDayKey(new Date())

  const [month, setMonth] = useState(() => startOfMonth(clampDay(selected?.startDate ?? new Date(), minDate, maxDate)))
  const [view, setView] = useState<View>('days')
  const [active, setActive] = useState(() => clampDay(selected?.startDate ?? new Date(), minDate, maxDate))
  /** First day of a range whose second day is still to be chosen. */
  const [anchor, setAnchor] = useState<Date | null>(null)
  const [hovered, setHovered] = useState<Date | null>(null)
  const dragStart = useRef<Date | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  /** Selector to focus after the next render (keyboard moves and view changes only). */
  const focusNext = useRef<string | null>(null)

  /** Shows a month and leaves the first of `days` on screen (or its first day) as the one reachable with Tab. */
  const showMonth = (next: Date, days: Date[] = [active]): void => {
    const target = startOfMonth(clampDay(next, minDate, maxDate))
    const end = addMonths(target, months)
    setMonth(target)
    setActive([...days, target].map((day) => clampDay(day, minDate, maxDate)).find((day) => day >= target && day < end) ?? target)
  }

  // The selection changed from outside (a preset, a form): show it if it is not on screen.
  const [shownKey, setShownKey] = useState(`${startKey}/${endKey}`)
  if (shownKey !== `${startKey}/${endKey}`) {
    setShownKey(`${startKey}/${endKey}`)
    if (selected !== null) {
      const visible = monthsBetween(month, selected.endDate) >= 0 && monthsBetween(month, selected.startDate) < months
      showMonth(visible ? month : selected.startDate, [selected.startDate, selected.endDate])
    }
    // Only the one-day range sent by the first click keeps waiting for the second.
    if (anchor !== null && (toDayKey(anchor) !== startKey || startKey !== endKey)) setAnchor(null)
  }

  useEffect(() => {
    if (focusNext.current === null) return
    rootRef.current?.querySelector<HTMLElement>(focusNext.current)?.focus({ preventScroll: view === 'days' })
    focusNext.current = null
  })

  const names = useMemo(() => {
    const format = (options: Intl.DateTimeFormatOptions): ((date: Date) => string) => {
      const formatter = new Intl.DateTimeFormat(locale, options)
      return (date) => formatter.format(date)
    }
    return {
      day: format({ day: 'numeric', month: 'long', year: 'numeric' }),
      month: format({ month: 'long' }),
      shortMonth: format({ month: 'short', year: 'numeric' }),
      weekday: format({ weekday: 'short' }),
      longWeekday: format({ weekday: 'long' })
    }
  }, [locale])

  const weekStartsOn = locale.toLowerCase().startsWith('es') ? 1 : 0
  const isDisabled = (key: string): boolean => (minKey !== '' && key < minKey) || (maxKey !== '' && key > maxKey)
  const isMonthDisabled = (date: Date): boolean =>
    (minDate !== undefined && monthsBetween(minDate, date) < 0) || (maxDate !== undefined && monthsBetween(maxDate, date) > 0)

  const pick = (day: Date): void => {
    setActive(day)
    if (props.mode !== 'range') {
      props.onChange(day)
      return
    }
    setHovered(null)
    setAnchor(anchor === null ? day : null)
    props.onChange(inOrder(anchor ?? day, day))
  }

  const finishDrag = (day: Date): void => {
    const start = dragStart.current
    dragStart.current = null
    if (props.mode !== 'range' || start === null || toDayKey(start) === toDayKey(day)) return
    setAnchor(null)
    setHovered(null)
    setActive(day)
    props.onChange(inOrder(start, day))
  }

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, day: Date): void => {
    const weekDay = (day.getDay() - weekStartsOn + 7) % 7
    const moves: Partial<Record<string, () => Date>> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekDay),
      End: () => addDays(day, 6 - weekDay),
      PageUp: () => addMonths(day, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(day, event.shiftKey ? 12 : 1)
    }
    const target = moves[event.key]?.()
    if (target === undefined) return
    event.preventDefault()
    const next = clampDay(target, minDate, maxDate)
    setActive(next)
    if (anchor !== null) setHovered(next)
    const offset = monthsBetween(month, next)
    if (offset < 0) setMonth(startOfMonth(next))
    else if (offset >= months) setMonth(addMonths(startOfMonth(next), 1 - months))
    focusNext.current = `[data-day="${toDayKey(next)}"]`
  }

  const openView = (next: View): void => {
    const target = view === next ? 'days' : next
    focusNext.current = target === 'days' ? null : '[aria-pressed="true"]'
    setView(target)
  }

  const chooseMonth = (next: Date): void => {
    showMonth(next)
    focusNext.current = `[data-view="${view}"]`
    setView('days')
  }

  const drag = dragStart.current
  const previewStart = anchor ?? drag
  const preview = isRange && previewStart !== null && hovered !== null ? inOrder(previewStart, hovered) : null
  const previewFrom = toDayKey(preview?.startDate)
  const previewTo = toDayKey(preview?.endDate)
  const activeKey = toDayKey(active)

  const renderDay = (day: Date, shown: Date): ReactElement => {
    const key = toDayKey(day)
    // Neighbouring days only complete the week: the same day is available in its own month.
    if (day.getMonth() !== shown.getMonth()) {
      return <span aria-hidden='true' className={styles.outside}>{day.getDate()}</span>
    }
    const isSelected = startKey !== '' && key >= startKey && key <= endKey
    const isEdge = isSelected && (key === startKey || key === endKey)
    return (
      <button
        aria-current={key === todayKey ? 'date' : undefined}
        aria-label={names.day(day)}
        className={styles.day}
        data-day={key}
        data-edge={isEdge || undefined}
        data-end={key === endKey || undefined}
        data-preview={(preview !== null && key >= previewFrom && key <= previewTo) || undefined}
        data-selected={isSelected || undefined}
        data-start={key === startKey || undefined}
        disabled={isDisabled(key)}
        onClick={() => { pick(day) }}
        onKeyDown={(event) => { moveFocus(event, day) }}
        onMouseDown={() => { dragStart.current = isRange ? day : null }}
        onMouseEnter={(event) => {
          if (event.buttons !== 1) dragStart.current = null
          if (isRange && (anchor !== null || dragStart.current !== null)) setHovered(day)
        }}
        onMouseUp={() => { finishDrag(day) }}
        tabIndex={key === activeKey ? 0 : -1}
        type='button'
      >
        <span className={styles.number}>{day.getDate()}</span>
      </button>
    )
  }

  const renderMonth = (shown: Date): ReactElement => {
    const weeks = monthWeeks(shown, weekStartsOn, fixedHeight)
    const title = `${capitalize(names.month(shown))} ${shown.getFullYear()}`
    return (
      <div className={styles.month} key={toDayKey(shown)}>
        {months > 1 && <div aria-hidden='true' className={styles.month_name}>{names.shortMonth(shown)}</div>}
        <div aria-label={title} aria-multiselectable={isRange || undefined} role='grid'>
          <div className={styles.week} role='row'>
            {weeks[0].map((day) => (
              <span aria-label={names.longWeekday(day)} className={styles.weekday} key={day.getDay()} role='columnheader'>
                {names.weekday(day)}
              </span>
            ))}
          </div>
          {weeks.map((week) => (
            <div className={styles.week} key={toDayKey(week[0])} role='row'>
              {week.map((day) => {
                const key = toDayKey(day)
                const own = day.getMonth() === shown.getMonth()
                return (
                  <div
                    aria-selected={own ? startKey !== '' && key >= startKey && key <= endKey : undefined}
                    className={styles.cell}
                    key={key}
                    role='gridcell'
                  >
                    {renderDay(day, shown)}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderOption = (date: Date, label: string, pressed: boolean, unavailable: boolean): ReactElement => (
    <button
      aria-pressed={pressed}
      className={styles.option}
      disabled={unavailable}
      key={label}
      onClick={() => { chooseMonth(date) }}
      type='button'
    >
      {label}
    </button>
  )

  const canGoBack = view === 'days' && !isMonthDisabled(addMonths(month, -1))
  const canGoForward = view === 'days' && !isMonthDisabled(addMonths(month, 1))
  const year = month.getFullYear()
  const thisYear = new Date().getFullYear()
  const lastYear = Math.max(maxDate?.getFullYear() ?? thisYear + YEARS_AHEAD, year)
  const firstYear = Math.min(minDate?.getFullYear() ?? thisYear - YEARS_BACK, year)

  return (
    <div
      className={styles.calendar}
      data-months={months}
      onMouseLeave={() => {
        dragStart.current = null
        setHovered(null)
      }}
      onMouseUp={() => {
        // Days finish their own drag first: this one was dropped where nothing can be chosen.
        if (dragStart.current === null) return
        dragStart.current = null
        setHovered(null)
      }}
      ref={rootRef}
    >
      <div className={styles.header}>
        <button
          aria-disabled={!canGoBack}
          aria-label='Mes anterior'
          className={styles.nav}
          onClick={() => { if (canGoBack) showMonth(addMonths(month, -1)) }}
          type='button'
        >
          <span aria-hidden='true' className={styles.previous} />
        </button>
        <div className={styles.pickers}>
          <button
            aria-expanded={view === 'months'}
            aria-label={`Cambiar mes: ${names.month(month)}`}
            className={styles.picker}
            data-view='months'
            onClick={() => { openView('months') }}
            type='button'
          >
            {capitalize(names.month(month))}
          </button>
          <button
            aria-expanded={view === 'years'}
            aria-label={`Cambiar año: ${year}`}
            className={styles.picker}
            data-view='years'
            onClick={() => { openView('years') }}
            type='button'
          >
            {year}
          </button>
        </div>
        <button
          aria-disabled={!canGoForward}
          aria-label='Mes siguiente'
          className={styles.nav}
          onClick={() => { if (canGoForward) showMonth(addMonths(month, 1)) }}
          type='button'
        >
          <span aria-hidden='true' className={styles.next} />
        </button>
      </div>

      {view === 'days' && (
        <div className={styles.months}>
          {Array.from({ length: months }, (_, index) => renderMonth(addMonths(month, index)))}
        </div>
      )}
      {view === 'months' && (
        <div aria-label='Mes' className={styles.options} role='group'>
          {Array.from({ length: 12 }, (_, index) => {
            const date = new Date(year, index, 1)
            return renderOption(date, capitalize(names.month(date)), index === month.getMonth(), isMonthDisabled(date))
          })}
        </div>
      )}
      {view === 'years' && (
        <div aria-label='Año' className={styles.options} role='group'>
          {Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
            const date = new Date(lastYear - index, month.getMonth(), 1)
            return renderOption(date, String(lastYear - index), lastYear - index === year, false)
          })}
        </div>
      )}
    </div>
  )
}
