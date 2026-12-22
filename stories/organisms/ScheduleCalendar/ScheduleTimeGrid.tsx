'use client'

import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import { Icon } from '../../atoms/Icon'
import { Tooltip } from '../../atoms/Tooltip'
import { SegmentedControl } from '../../molecules/SegmentedControl'
import { CurrentTimeIndicator } from './CurrentTimeIndicator'
import { useClockValue } from './scheduleClock'
import {
  SECONDS_PER_DAY,
  WEEK_DAYS,
  buildSegments,
  findConflicts,
  formatDurationShort,
  formatTimeOfDay,
  getZonedNow,
  segmentState,
  snapSeconds,
  summarizeDay,
  toStorageTime,
  weekDates,
  withDraft,
  type ScheduleSegment,
  type SegmentState,
  type StoreSchedule
} from './scheduleTime'
import styles from './styles.module.css'

export interface ScheduleDraft {
  day: number
  /** Segundos desde las 00:00. */
  start: number
  /** Final exclusivo; 86 400 = fin del día; menor que start si cruza la medianoche. */
  end: number
  schedule?: StoreSchedule
  source: 'create' | 'move' | 'resize' | 'open'
}

export interface ScheduleTimeGridHandle {
  /** Desplaza la vista a la hora actual (con margen de contexto) y enfoca el día de hoy. */
  scrollToNow: (behavior?: ScrollBehavior) => void
}

export interface ScheduleTimeGridProps {
  schedules: StoreSchedule[]
  timeZone: string
  /** Altura de una hora en píxeles (zoom). */
  hourHeight: number
  /** Intervalo de ajuste al crear, mover y redimensionar, en minutos. */
  stepMinutes: number
  /** «Abierto todos los días»: los horarios no aplican y la cuadrícula se atenúa. */
  openAll?: boolean
  readOnly?: boolean
  /** Día seleccionado (resaltado) mientras se edita. */
  selectedDay?: number | null
  /** Se llama al soltar una creación, movimiento o redimensión, o al abrir un horario o un día. */
  onDraft: (draft: ScheduleDraft) => void
  className?: string
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
/** Fracción del alto visible por encima de la hora actual al entrar o pulsar «Ahora». */
const NOW_ANCHOR = 0.4
const DRAG_THRESHOLD_PX = 4
/** Mover un horario exige un gesto más claro que crear uno: evita desplazar un minuto al hacer clic. */
const MOVE_THRESHOLD_PX = 8

const STATE_LABEL: Record<SegmentState, string> = {
  active: 'En curso',
  upcoming: 'Próximo',
  finished: 'Finalizado',
  scheduled: ''
}

interface DragState {
  mode: 'create' | 'move' | 'resize-start' | 'resize-end' | 'open'
  pointerId: number
  originY: number
  originSec: number
  segment?: ScheduleSegment
  moved: boolean
}

interface Preview { day: number, start: number, end: number, schedule?: StoreSchedule, mode: DragState['mode'] }

/** Si un extremo tiene segundos, ambos se muestran con segundos para que el rango sea legible. */
const rangeText = (start: number, end: number): string => {
  const seconds = start % 60 !== 0 || end % 60 !== 0
  return `${formatTimeOfDay(start, { seconds })} – ${formatTimeOfDay(end, { seconds })}`
}

interface TimeBlockProps {
  segment: ScheduleSegment
  pxPerSecond: number
  state: SegmentState
  conflict: boolean
  selected: boolean
  hidden: boolean
  readOnly: boolean
  /** «Abierto 24/7» activo: el horario está guardado pero no se aplica. */
  suspended: boolean
  onOpen: (segment: ScheduleSegment) => void
}

/** Bloque de un horario. Conserva su posición y duración reales; si no cabe el texto, lo muestra un tooltip. */
const TimeBlock = memo(({ segment, pxPerSecond, state, conflict, selected, hidden, readOnly, suspended, onOpen }: TimeBlockProps) => {
  const height = (segment.end - segment.start) * pxPerSecond
  const fullDay = segment.start === 0 && segment.end === SECONDS_PER_DAY && segment.range.fullDay
  const shown = rangeText(segment.range.start, segment.range.end)
  const duration = formatDurationShort(segment.range.duration)
  const continuation = segment.continuesFromPrevious ? 'Viene del día anterior' : segment.continuesNext ? 'Continúa al día siguiente' : ''
  const stateText = conflict ? 'Conflicto' : suspended ? 'En pausa' : STATE_LABEL[state]
  const label = [fullDay ? 'Todo el día' : shown, `Duración ${duration}`, stateText, continuation, readOnly ? '' : 'Editar'].filter(Boolean).join('. ')
  const size = height >= 56 ? 'lg' : height >= 30 ? 'md' : height >= 16 ? 'sm' : 'xs'
  const locked = readOnly || segment.range.overnight || fullDay

  const button = (
    <button
      aria-label={label}
      aria-pressed={selected || undefined}
      className={styles.block}
      data-block='true'
      data-conflict={conflict || undefined}
      data-full-day={fullDay || undefined}
      data-hidden={hidden || undefined}
      data-locked={locked || undefined}
      data-long={segment.end - segment.start >= 8 * 3600 || undefined}
      data-selected={selected || undefined}
      data-size={size}
      data-state={suspended ? 'suspended' : state}
      data-suspended={suspended || undefined}
      data-segment-start={segment.start}
      onClick={event => { if (event.detail === 0) onOpen(segment) }}
      style={{ top: segment.start * pxPerSecond, height: Math.max(height, 2) }}
      type='button'
    >
      {fullDay
        ? (
          <span className={styles.blockBody}>
            <span className={styles.blockTime}>
              <Icon color='currentColor' icon='time' size={14} />
              Todo el día
            </span>
            <span className={styles.blockMeta}>
              24 h
              {stateText !== '' && <span className={styles.blockState}>{stateText}</span>}
            </span>
          </span>
          )
        : size !== 'xs' && (
          <span className={styles.blockBody}>
            <span className={styles.blockTime}>{shown}</span>
            {size === 'lg' && (
              <span className={styles.blockMeta}>
                {duration}
                {stateText !== '' && <span className={styles.blockState}>{stateText}</span>}
              </span>
            )}
            {size === 'lg' && continuation !== '' && height >= 76 && <span className={styles.blockNote}>{continuation}</span>}
          </span>
        )}
      {!readOnly && size === 'lg' && (
        <span aria-hidden='true' className={styles.blockEdit}>
          <Icon color='currentColor' icon='IconEdit' size={14} />
        </span>
      )}
      {!locked && (
        <>
          <span aria-hidden='true' className={styles.handle} data-handle='start' />
          <span aria-hidden='true' className={styles.handle} data-handle='end' />
        </>
      )}
    </button>
  )

  if (size !== 'lg') {
    return (
      <div className={styles.blockSlot} style={{ top: segment.start * pxPerSecond, height: Math.max(height, 2) }}>
        <Tooltip portal position='right' text={`${shown} · ${duration}${stateText !== '' ? ` · ${stateText}` : ''}`}>
          {React.cloneElement(button, { style: { top: 0, height: '100%' } })}
        </Tooltip>
      </div>
    )
  }
  return button
})
TimeBlock.displayName = 'TimeBlock'

interface DayColumnProps {
  day: number
  segments: ScheduleSegment[]
  pxPerSecond: number
  stepSeconds: number
  isToday: boolean
  nowSeconds: number
  conflictStarts: Set<string>
  preview: Preview | null
  previewConflict: string | null
  selected: boolean
  focused: boolean
  readOnly: boolean
  suspended: boolean
  timeZone: string
  onPreview: (preview: Preview | null) => void
  onDraft: (draft: ScheduleDraft) => void
}

const DayColumn = memo(({
  day, segments, pxPerSecond, stepSeconds, isToday, nowSeconds, conflictStarts, preview, previewConflict,
  selected, focused, readOnly, suspended, timeZone, onPreview, onDraft
}: DayColumnProps) => {
  const trackRef = useRef<HTMLDivElement>(null)
  const hoverRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const previewRef = useRef<Preview | null>(null)

  const secondsAt = useCallback((clientY: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (rect === undefined) return 0
    return Math.max(0, Math.min(SECONDS_PER_DAY, (clientY - rect.top) / pxPerSecond))
  }, [pxPerSecond])

  const setPreview = useCallback((next: Preview | null) => {
    previewRef.current = next
    onPreview(next)
  }, [onPreview])

  const cancel = useCallback(() => {
    const drag = dragRef.current
    if (drag !== null && trackRef.current?.hasPointerCapture?.(drag.pointerId) === true) trackRef.current.releasePointerCapture(drag.pointerId)
    dragRef.current = null
    setPreview(null)
  }, [setPreview])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && dragRef.current !== null) {
        event.preventDefault()
        cancel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cancel])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement
    const blockEl = target.closest<HTMLElement>('[data-block]')
    const handle = target.closest<HTMLElement>('[data-handle]')?.dataset.handle
    const segment = blockEl !== null ? segments.find(item => String(item.start) === blockEl.dataset.segmentStart) : undefined
    const locked = blockEl?.dataset.locked === 'true'
    let mode: DragState['mode'] = 'create'
    if (segment !== undefined) mode = locked || readOnly ? 'open' : handle === 'start' ? 'resize-start' : handle === 'end' ? 'resize-end' : 'move'
    else if (readOnly) return
    dragRef.current = { mode, pointerId: event.pointerId, originY: event.clientY, originSec: secondsAt(event.clientY), segment, moved: false }
    // En táctil no se captura el puntero: un desplazamiento vertical debe seguir haciendo scroll.
    if (event.pointerType !== 'touch' && mode !== 'open') {
      trackRef.current?.setPointerCapture?.(event.pointerId)
      event.preventDefault()
    }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    const sec = secondsAt(event.clientY)
    if (drag === null) {
      if (hoverRef.current !== null && event.pointerType === 'mouse' && !readOnly) {
        const target = event.target as HTMLElement
        const overBlock = target.closest('[data-block]') !== null
        // La franja muestra exactamente lo que crearía un clic (mismo cálculo que onPointerUp).
        const slot = Math.min(Math.floor(sec / stepSeconds) * stepSeconds, SECONDS_PER_DAY - stepSeconds)
        const end = Math.min(SECONDS_PER_DAY, slot + Math.max(stepSeconds, 3600))
        hoverRef.current.style.transform = `translate3d(0, ${slot * pxPerSecond}px, 0)`
        hoverRef.current.style.height = `${Math.max((end - slot) * pxPerSecond, 2)}px`
        hoverRef.current.dataset.visible = overBlock ? 'false' : 'true'
        hoverRef.current.textContent = `+ ${formatTimeOfDay(slot)} – ${formatTimeOfDay(end)}`
      }
      return
    }
    if (drag.mode === 'open' || event.pointerType === 'touch') return
    if (!drag.moved && Math.abs(event.clientY - drag.originY) < (drag.mode === 'move' ? MOVE_THRESHOLD_PX : DRAG_THRESHOLD_PX)) return
    drag.moved = true
    const step = stepSeconds
    if (drag.mode === 'create') {
      const a = snapSeconds(drag.originSec, step)
      const b = snapSeconds(sec, step)
      let start = Math.min(a, b)
      let end = Math.max(a, b)
      if (end - start < step) {
        end = Math.min(SECONDS_PER_DAY, start + step)
        start = Math.min(start, end - step)
      }
      setPreview({ day, start, end, mode: drag.mode })
      return
    }
    const segment = drag.segment
    if (segment === undefined) return
    const { start: segStart, end: segEnd } = segment
    if (drag.mode === 'move') {
      const duration = segEnd - segStart
      const start = snapSeconds(segStart + (sec - drag.originSec), step, { max: SECONDS_PER_DAY - duration })
      setPreview({ day, start, end: start + duration, schedule: segment.schedule, mode: drag.mode })
    } else if (drag.mode === 'resize-start') {
      const start = snapSeconds(sec, step, { max: segEnd - Math.min(step, segEnd) })
      setPreview({ day, start: Math.min(start, segEnd - 1), end: segEnd, schedule: segment.schedule, mode: drag.mode })
    } else {
      const end = snapSeconds(sec, step, { min: segStart + Math.min(step, SECONDS_PER_DAY - segStart) })
      setPreview({ day, start: segStart, end: Math.max(end, segStart + 1), schedule: segment.schedule, mode: drag.mode })
    }
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    if (drag === null) return
    const current = previewRef.current
    cancel()
    // Un movimiento que vuelve a la posición original no cambia nada: no abre el formulario.
    const unchanged = current !== null && drag.segment !== undefined && current.start === drag.segment.start && current.end === drag.segment.end
    if (drag.moved && current !== null && !unchanged) {
      onDraft({
        day,
        start: current.start,
        end: current.end,
        schedule: current.schedule,
        source: current.mode === 'create' ? 'create' : current.mode === 'move' ? 'move' : 'resize'
      })
      return
    }
    if (drag.segment !== undefined) {
      onDraft({ day: Number(drag.segment.schedule.schDay), start: drag.segment.range.start, end: drag.segment.range.end, schedule: drag.segment.schedule, source: 'open' })
      return
    }
    if (readOnly) return
    const start = Math.min(Math.floor(secondsAt(event.clientY) / stepSeconds) * stepSeconds, SECONDS_PER_DAY - stepSeconds)
    onDraft({ day, start, end: Math.min(SECONDS_PER_DAY, start + Math.max(stepSeconds, 3600)), source: 'create' })
  }

  const onPointerLeave = (): void => {
    if (hoverRef.current !== null) hoverRef.current.dataset.visible = 'false'
  }

  const dayInfo = WEEK_DAYS.find(item => item.value === day)
  const isPreviewHere = preview !== null && preview.day === day
  const previewSchedule = isPreviewHere ? preview.schedule : undefined

  return (
    <div
      aria-label={`${dayInfo?.label ?? ''}: ${segments.length === 0 ? 'sin horario' : segments.map(item => rangeText(item.start, item.end)).join(', ')}`}
      className={styles.column}
      data-focused={focused || undefined}
      data-readonly={readOnly || undefined}
      data-selected={selected || undefined}
      data-today={isToday || undefined}
      onPointerCancel={cancel}
      onPointerDown={onPointerDown}
      onPointerLeave={onPointerLeave}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      ref={trackRef}
      role='group'
    >
      <div aria-hidden='true' className={styles.hover} data-visible='false' ref={hoverRef} />
      {segments.length === 0 && !readOnly && <span className={styles.emptyHint}>Clic o arrastra para crear</span>}
      {segments.map(segment => (
        <TimeBlock
          conflict={conflictStarts.has(`${day}:${segment.start}`)}
          hidden={previewSchedule !== undefined && previewSchedule === segment.schedule}
          key={`${String(segment.schedule.schId ?? day)}-${segment.start}`}
          onOpen={item => onDraft({ day: Number(item.schedule.schDay), start: item.range.start, end: item.range.end, schedule: item.schedule, source: 'open' })}
          pxPerSecond={pxPerSecond}
          readOnly={readOnly}
          segment={segment}
          selected={selected}
          state={segmentState(segment, { weekday: isToday ? day : -1, secondsOfDay: nowSeconds })}
          suspended={suspended}
        />
      ))}
      {isPreviewHere && (
        <div
          aria-live='polite'
          className={styles.preview}
          data-conflict={previewConflict !== null || undefined}
          style={{ top: preview.start * pxPerSecond, height: Math.max((preview.end - preview.start) * pxPerSecond, 2) }}
        >
          <span className={styles.previewInfo}>
            <strong>{`${formatTimeOfDay(preview.start, { seconds: true })} – ${formatTimeOfDay(preview.end, { seconds: true })}`}</strong>
            <span>{`Duración: ${formatDurationShort(preview.end - preview.start)}`}</span>
            {previewConflict !== null && <span className={styles.previewConflict}>{previewConflict}</span>}
          </span>
        </div>
      )}
      {isToday && <CurrentTimeIndicator pxPerSecond={pxPerSecond} timeZone={timeZone} variant='line' />}
    </div>
  )
})
DayColumn.displayName = 'DayColumn'

/**
 * Cuadrícula semanal de horarios recurrentes con escala ajustable. Sin celdas por intervalo: las
 * líneas de la escala son fondos CSS y cada horario es un único elemento posicionado.
 */
export const ScheduleTimeGrid = forwardRef<ScheduleTimeGridHandle, ScheduleTimeGridProps>(({
  schedules,
  timeZone,
  hourHeight,
  stepMinutes,
  openAll = false,
  readOnly = false,
  selectedDay = null,
  onDraft,
  className
}, ref) => {
  const viewportRef = useRef<HTMLDivElement>(null)
  /** La persona ya desplazó la vista: no se vuelve a recolocar sola. */
  const userScrolledRef = useRef(false)
  const headerRef = useRef<HTMLDivElement>(null)
  const pxPerSecond = hourHeight / 3600
  const stepSeconds = Math.max(1, stepMinutes) * 60
  const segmentsByDay = useMemo(() => buildSegments(schedules), [schedules])
  const conflicts = useMemo(() => findConflicts(schedules), [schedules])
  const conflictStarts = useMemo(() => {
    const keys = new Set<string>()
    conflicts.forEach(conflict => {
      ;[conflict.day, (conflict.day + 6) % 7].forEach(day => {
        segmentsByDay[day].forEach(segment => {
          if (segment.start < conflict.end && conflict.start < segment.end) keys.add(`${day}:${segment.start}`)
        })
      })
    })
    return keys
  }, [conflicts, segmentsByDay])

  // Solo cambia cuando cambia el día o el estado (en curso/próximo/finalizado) de alguna franja de hoy.
  const clockKey = useClockValue(now => {
    const zoned = getZonedNow(now, timeZone)
    const states = segmentsByDay[zoned.weekday].map(segment => segmentState(segment, zoned)[0]).join('')
    return `${zoned.dayKey}|${zoned.weekday}|${states}`
  })
  const zoned = useMemo(() => getZonedNow(Date.now(), timeZone), [clockKey, timeZone])
  const dates = useMemo(() => weekDates(zoned), [zoned.dayKey])

  const [focusedDay, setFocusedDay] = useState<number>(zoned.weekday)
  const [preview, setPreview] = useState<Preview | null>(null)

  const previewConflict = useMemo(() => {
    if (preview === null) return null
    const owner = preview.schedule !== undefined ? Number(preview.schedule.schDay) : preview.day
    const draft = withDraft(schedules, [owner], toStorageTime(preview.start), toStorageTime(preview.end))
    return findConflicts(draft)[0]?.message ?? null
  }, [preview, schedules])

  /** Coloca `seconds` a ~40 % del alto visible (bajo los encabezados fijos), dentro de los límites del scroll. */
  const scrollToSeconds = useCallback((seconds: number, behavior: ScrollBehavior = 'auto') => {
    const viewport = viewportRef.current
    if (viewport === null) return
    const header = headerRef.current?.offsetHeight ?? 0
    const visible = Math.max(0, viewport.clientHeight - header)
    const max = Math.max(0, viewport.scrollHeight - viewport.clientHeight)
    const top = Math.min(max, Math.max(0, (seconds * pxPerSecond) - (visible * NOW_ANCHOR)))
    if (typeof viewport.scrollTo === 'function') viewport.scrollTo({ top, behavior })
    else viewport.scrollTop = top
  }, [pxPerSecond])

  const scrollToNow = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const now = getZonedNow(Date.now(), timeZone)
    setFocusedDay(now.weekday)
    if (behavior === 'smooth') userScrolledRef.current = false
    scrollToSeconds(now.secondsOfDay, behavior)
    const column = viewportRef.current?.querySelector<HTMLElement>('[data-today="true"]')
    const viewport = viewportRef.current
    if (column != null && viewport !== null && viewport.scrollWidth > viewport.clientWidth) {
      viewport.scrollTo({ left: Math.max(0, column.offsetLeft - 64), behavior })
    }
  }, [scrollToSeconds, timeZone])

  useImperativeHandle(ref, () => ({ scrollToNow }), [scrollToNow])

  // Posición inicial: la hora actual. Si el contenedor aún no tiene su alto final (carga del layout,
  // fuentes, paneles), se recoloca al cambiar de tamaño hasta que la persona use el scroll; después
  // nunca se fuerza.
  useLayoutEffect(() => { scrollToNow('auto') }, [])
  useEffect(() => {
    const viewport = viewportRef.current
    if (viewport === null) return
    const stop = (): void => { userScrolledRef.current = true }
    const keys = (event: KeyboardEvent): void => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) stop() }
    viewport.addEventListener('wheel', stop, { passive: true })
    viewport.addEventListener('touchstart', stop, { passive: true })
    viewport.addEventListener('pointerdown', stop)
    viewport.addEventListener('keydown', keys)
    const observer = typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => { if (!userScrolledRef.current) scrollToNow('auto') })
      : null
    observer?.observe(viewport)
    return () => {
      viewport.removeEventListener('wheel', stop)
      viewport.removeEventListener('touchstart', stop)
      viewport.removeEventListener('pointerdown', stop)
      viewport.removeEventListener('keydown', keys)
      observer?.disconnect()
    }
  }, [scrollToNow])

  // Al cambiar la escala se conserva la hora que estaba en el centro de la vista.
  const lastHourHeight = useRef(hourHeight)
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const previous = lastHourHeight.current
    lastHourHeight.current = hourHeight
    if (viewport === null || previous === hourHeight) return
    const header = headerRef.current?.offsetHeight ?? 0
    const visible = viewport.clientHeight - header
    const centerSeconds = (viewport.scrollTop + (visible / 2)) / (previous / 3600)
    viewport.scrollTop = Math.max(0, (centerSeconds * pxPerSecond) - (visible / 2))
  }, [hourHeight, pxPerSecond])

  // Variables CSS de la escala: un objeto tipado en lugar de una aserción.
  const canvasStyle: React.CSSProperties & Record<'--hour-h' | '--day-h', string> = { '--hour-h': `${hourHeight}px`, '--day-h': `${hourHeight * 24}px` }
  const detail = hourHeight >= 160 ? 'fine' : hourHeight >= 88 ? 'quarter' : hourHeight >= 40 ? 'half' : 'hour'
  const nowSeconds = zoned.secondsOfDay

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')} data-open-all={openAll || undefined}>
      <div className={styles.dayPicker}>
        <SegmentedControl
          ariaLabel='Día visible'
          onChange={value => setFocusedDay(Number(value))}
          options={WEEK_DAYS.map(item => ({ value: String(item.value), label: item.shortLabel, hint: item.label }))}
          size='sm'
          value={String(focusedDay)}
          variant='chips'
        />
      </div>
      <div className={styles.viewport} ref={viewportRef} tabIndex={-1}>
        <div className={styles.canvas} data-detail={detail} style={canvasStyle}>
          <div className={styles.corner} ref={headerRef}>
            <span className={styles.cornerZone}>{timeZone.split('/').pop()?.replace(/_/g, ' ')}</span>
          </div>
          {WEEK_DAYS.map(item => {
            const summary = summarizeDay(segmentsByDay[item.value])
            const isToday = item.value === zoned.weekday
            const todayState = isToday ? segmentsByDay[item.value].some(segment => segmentState(segment, zoned) === 'active') : false
            return (
              <button
                aria-label={`${item.label} ${dates[item.value]}${isToday ? ', hoy' : ''}. ${openAll ? 'Atención continua' : summary.totalSeconds === 0 ? 'Sin horario' : summary.fullDay ? 'Todo el día' : `${formatDurationShort(summary.totalSeconds)} de atención`}.${readOnly ? '' : ' Editar horario'}`}
                className={styles.dayHeader}
                data-focused={item.value === focusedDay || undefined}
                data-selected={item.value === selectedDay || undefined}
                data-today={isToday || undefined}
                disabled={readOnly}
                key={item.value}
                onClick={() => {
                  const first = segmentsByDay[item.value].find(segment => !segment.continuesFromPrevious)
                  onDraft(first !== undefined
                    ? { day: item.value, start: first.range.start, end: first.range.end, schedule: first.schedule, source: 'open' }
                    : { day: item.value, start: 8 * 3600, end: 17 * 3600, source: 'create' })
                }}
                type='button'
              >
                <span className={styles.dayName}>{item.shortLabel}</span>
                <span className={styles.dayNumber}>{dates[item.value]}</span>
                <span className={styles.dayTotal} data-closed={(!openAll && summary.totalSeconds === 0) || undefined} data-full={(openAll || summary.fullDay) || undefined}>
                  {isToday && !openAll && summary.totalSeconds > 0 && (
                    <span aria-hidden='true' className={styles.dayLive} data-open={todayState || undefined} title={todayState ? 'Abierto ahora' : 'Fuera de horario'} />
                  )}
                  {openAll ? 'Continuo' : summary.fullDay ? 'Todo el día' : summary.totalSeconds === 0 ? 'Cerrado' : formatDurationShort(summary.totalSeconds)}
                </span>
              </button>
            )
          })}
          <div aria-hidden='true' className={styles.gutter}>
            {HOURS.map(hour => (
              <span className={styles.hourLabel} key={hour} style={{ top: hour * hourHeight }}>
                {hour === 0 ? '' : `${String(hour).padStart(2, '0')}:00`}
              </span>
            ))}
            <CurrentTimeIndicator pxPerSecond={pxPerSecond} timeZone={timeZone} variant='label' />
          </div>
          {WEEK_DAYS.map(item => (
            <DayColumn
              conflictStarts={conflictStarts}
              day={item.value}
              focused={item.value === focusedDay}
              isToday={item.value === zoned.weekday}
              key={item.value}
              nowSeconds={nowSeconds}
              onDraft={onDraft}
              onPreview={setPreview}
              preview={preview !== null && preview.day === item.value ? preview : null}
              previewConflict={preview !== null && preview.day === item.value ? previewConflict : null}
              pxPerSecond={pxPerSecond}
              readOnly={readOnly}
              segments={segmentsByDay[item.value]}
              selected={item.value === selectedDay}
              stepSeconds={stepSeconds}
              suspended={openAll}
              timeZone={timeZone}
            />
          ))}
        </div>
      </div>
      {conflicts.length > 0 && (
        <p className={styles.conflictNote} role='status'>
          <Icon color='currentColor' icon='IconWarning' size={16} />
          {conflicts[0].message}
        </p>
      )}
    </div>
  )
})
ScheduleTimeGrid.displayName = 'ScheduleTimeGrid'
