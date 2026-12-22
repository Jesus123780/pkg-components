'use client'

import React, { useEffect, useId, useMemo, useState } from 'react'

import { Button } from '../../atoms/Button'
import { CheckboxCube as Checkbox } from '../../atoms/Checkbox'
import { Icon } from '../../atoms/Icon'
import { InputTimeHours } from '../../molecules/Inputs/InputTimeHours'
import { SegmentedControl } from '../../molecules/SegmentedControl'
import { AwesomeModal } from '../AwesomeModal'
import { STEP_OPTIONS } from './ScheduleHeader'
import {
  RANGE_ERROR_MESSAGES,
  SECONDS_PER_DAY,
  WEEK_DAYS,
  dayLabel,
  findConflicts,
  formatDurationLong,
  formatTimeOfDay,
  isActiveSchedule,
  parseTimeOfDay,
  resolveRange,
  timeSuggestions,
  validateRange,
  withDraft,
  type StoreSchedule
} from './scheduleTime'
import styles from './editor.module.css'

export interface ScheduleEditorValue {
  days: number[]
  /** `HH:mm` o `HH:mm:ss`. */
  start: string
  /** `HH:mm`, `HH:mm:ss` o `24:00`. */
  end: string
}

export interface ScheduleEditorProps {
  show: boolean
  initial: ScheduleEditorValue
  /** Horarios guardados: para avisar qué se reemplaza y validar conflictos con días vecinos. */
  schedules: StoreSchedule[]
  stepMinutes: number
  onStepChange?: (value: number) => void
  saving?: boolean
  /** Error devuelto al guardar. */
  error?: string | null
  /** Texto del origen de la edición (p. ej. «Ajustado arrastrando en el calendario»). */
  hint?: string | null
  onSave: (value: ScheduleEditorValue) => void
  /** Marca como cerrados los días seleccionados que tienen horario. */
  onCloseDays?: (days: number[]) => void
  onHide: () => void
}

const PRESETS = [
  { label: 'Lunes a viernes', days: [1, 2, 3, 4, 5] },
  { label: 'Fin de semana', days: [6, 0] },
  { label: 'Todos', days: [1, 2, 3, 4, 5, 6, 0] }
] as const

const sameDays = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every(day => b.includes(day))

/** «Lunes a viernes», «Lunes, miércoles y sábado», «Todos los días». */
export const describeDays = (days: number[]): string => {
  const ordered = WEEK_DAYS.filter(item => days.includes(item.value)).map(item => item.label)
  if (ordered.length === 7) return 'Todos los días'
  if (ordered.length === 0) return 'Ningún día'
  const indexes = WEEK_DAYS.map((item, index) => (days.includes(item.value) ? index : -1)).filter(index => index >= 0)
  const contiguous = indexes.every((value, i) => i === 0 || value === indexes[i - 1] + 1)
  if (contiguous && ordered.length >= 3) return `${ordered[0]} a ${ordered[ordered.length - 1].toLowerCase()}`
  if (ordered.length === 1) return ordered[0]
  return `${ordered.slice(0, -1).join(', ')} y ${ordered[ordered.length - 1].toLowerCase()}`
}

/**
 * Formulario de creación y edición de horarios recurrentes. El modelo guarda un horario por día:
 * aplicar a varios días reemplaza el horario de cada uno.
 */
export const ScheduleEditor: React.FC<ScheduleEditorProps> = ({
  show,
  initial,
  schedules,
  stepMinutes,
  onStepChange,
  saving = false,
  error = null,
  hint = null,
  onSave,
  onCloseDays,
  onHide
}) => {
  const formId = useId()
  const [days, setDays] = useState<number[]>(initial.days)
  const [start, setStart] = useState(initial.start)
  const [end, setEnd] = useState(initial.end)
  const [showSeconds, setShowSeconds] = useState(() => /:\d{2}:\d{2}$/.test(initial.start) || /:\d{2}:\d{2}$/.test(initial.end))
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!show) return
    setDays(initial.days)
    setStart(initial.start)
    setEnd(initial.end)
    setShowSeconds(/:\d{2}:\d{2}$/.test(initial.start) || (/:\d{2}:\d{2}$/.test(initial.end) && !initial.end.startsWith('24')))
    setTouched(false)
  }, [show, initial])

  const fullDay = parseTimeOfDay(start) === 0 && (end === '24:00' || end === '24:00:00')
  const { range, error: rangeError } = validateRange(start, end)
  const conflict = useMemo(() => {
    if (range === null || days.length === 0) return null
    return findConflicts(withDraft(schedules, days, start, end))[0]?.message ?? null
  }, [range, days, schedules, start, end])

  const replaced = useMemo(() => days
    .map(day => schedules.find(schedule => Number(schedule.schDay) === day && isActiveSchedule(schedule)))
    .filter((schedule): schedule is StoreSchedule => schedule !== undefined)
    .filter(schedule => {
      const existing = resolveRange(schedule.schHoSta, schedule.schHoEnd)
      return existing !== null && (range === null || existing.start !== range.start || existing.end !== range.end)
    }), [days, schedules, range])

  const closable = days.filter(day => schedules.some(schedule => Number(schedule.schDay) === day && isActiveSchedule(schedule)))
  const errorText = days.length === 0 ? 'Elige al menos un día.' : rangeError !== null ? RANGE_ERROR_MESSAGES[rangeError] : conflict
  const canSave = errorText === null && !saving

  const toggleDay = (day: number): void => setDays(current => (current.includes(day) ? current.filter(item => item !== day) : [...current, day]))
  const suggestions = useMemo(() => timeSuggestions(stepMinutes), [stepMinutes])
  const endSuggestions = useMemo(() => timeSuggestions(stepMinutes, { endOfDay: true }).slice(1), [stepMinutes])

  const submit = (event: React.FormEvent): void => {
    event.preventDefault()
    setTouched(true)
    if (!canSave) return
    onSave({ days, start, end })
  }

  const setFullDay = (checked: boolean): void => {
    if (checked) {
      setStart(showSeconds ? '00:00:00' : '00:00')
      setEnd('24:00')
    } else {
      setStart(showSeconds ? '08:00:00' : '08:00')
      setEnd(showSeconds ? '17:00:00' : '17:00')
    }
  }

  const toggleSeconds = (checked: boolean): void => {
    setShowSeconds(checked)
    const normalize = (text: string, isEnd: boolean): string => {
      const value = parseTimeOfDay(text, { endOfDay: isEnd })
      if (value === null) return text
      return checked ? formatTimeOfDay(value, { seconds: true }) : formatTimeOfDay(Math.floor(value / 60) * 60, { seconds: false })
    }
    setStart(normalize(start, false))
    setEnd(normalize(end, true))
  }

  return (
    <AwesomeModal
      borderRadius='16px'
      customHeight='auto'
      footer={false}
      header
      onHide={onHide}
      padding={0}
      preventClose={saving}
      show={show}
      size={styles.modal}
      timeOut={200}
      title={days.length === 1 ? `Horario del ${dayLabel(days[0]).toLowerCase()}` : 'Horario de atención'}
    >
      <form aria-busy={saving} className={styles.form} id={formId} noValidate onSubmit={submit}>
        {hint !== null && <p className={styles.hint}>{hint}</p>}

        <fieldset className={styles.section}>
          <legend className={styles.label}>Días</legend>
          <div className={styles.days}>
            {WEEK_DAYS.map(item => (
              <Checkbox
                checked={days.includes(item.value)}
                id={`${formId}-day-${item.value}`}
                key={item.value}
                label={item.shortLabel}
                name='days'
                onChange={() => toggleDay(item.value)}
                size='sm'
              />
            ))}
          </div>
          <div className={styles.presets}>
            {PRESETS.map(preset => (
              <button
                aria-pressed={sameDays(days, preset.days)}
                className={styles.preset}
                key={preset.label}
                onClick={() => setDays([...preset.days])}
                type='button'
              >
                {preset.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className={styles.section}>
          <div className={styles.timesHeader}>
            <span className={styles.label}>Horario</span>
            <Checkbox checked={fullDay} id={`${formId}-full`} label='Abierto 24 horas' name='fullDay' onChange={event => setFullDay(event.target.checked)} size='sm' />
          </div>
          <div className={styles.times}>
            <label className={styles.field} htmlFor={`${formId}-start`}>
              <span>Apertura</span>
              <InputTimeHours
                ariaLabel='Hora de apertura'
                disabled={fullDay}
                error={touched && (rangeError === 'missing-start' || rangeError === 'invalid-start')}
                id={`${formId}-start`}
                onSelected={value => setStart(value)}
                stepMinutes={stepMinutes}
                times={suggestions}
                value={start}
                withSeconds={showSeconds}
              />
            </label>
            <span aria-hidden='true' className={styles.arrow}>→</span>
            <label className={styles.field} htmlFor={`${formId}-end`}>
              <span>Cierre</span>
              <InputTimeHours
                allowEndOfDay
                ariaLabel='Hora de cierre'
                disabled={fullDay}
                error={touched && (rangeError === 'missing-end' || rangeError === 'invalid-end' || rangeError === 'same-time')}
                id={`${formId}-end`}
                onSelected={value => setEnd(value)}
                stepMinutes={stepMinutes}
                times={endSuggestions}
                value={end}
                withSeconds={showSeconds}
              />
            </label>
          </div>
          <div className={styles.precision}>
            {onStepChange !== undefined && (
              <SegmentedControl
                ariaLabel='Intervalo de las sugerencias y las flechas'
                onChange={value => onStepChange(Number(value))}
                options={STEP_OPTIONS.map(step => ({ value: String(step), label: step === 60 ? '1 h' : `${step} min` }))}
                size='sm'
                value={String(stepMinutes)}
              />
            )}
            <Checkbox checked={showSeconds} id={`${formId}-seconds`} label='Precisión de segundos' name='seconds' onChange={event => toggleSeconds(event.target.checked)} size='sm' />
          </div>
          <p className={styles.keyboardHint}>Usa ↑ y ↓ para ajustar por intervalo; Mayús + flecha, por hora.</p>
        </div>

        <div aria-live='polite' className={styles.preview} data-invalid={(touched && errorText !== null) || undefined}>
          <Icon color='currentColor' icon='IconCalendarClock' size={20} />
          <div className={styles.previewText}>
            <span className={styles.previewDays}>{describeDays(days)}</span>
            {range !== null
              ? (
                <>
                  <strong className={styles.previewRange}>
                    {fullDay ? 'Abierto 24 horas' : `${formatTimeOfDay(range.start, { seconds: showSeconds })} – ${formatTimeOfDay(range.end, { seconds: showSeconds })}`}
                  </strong>
                  <span>
                    {`${formatDurationLong(range.duration)} de atención`}
                    {range.overnight && ' · termina al día siguiente'}
                  </span>
                </>
                )
              : <span className={styles.previewEmpty}>Completa la apertura y el cierre</span>}
          </div>
        </div>

        {range !== null && range.start === 0 && range.end === SECONDS_PER_DAY - 60 && (
          <p className={styles.notice}>
            <Icon color='currentColor' icon='IconInfo' size={16} />
            <span>
              Hasta las 23:59 queda un minuto sin atención cada día.{' '}
              <button className={styles.inlineAction} onClick={() => setFullDay(true)} type='button'>Usar 24 horas</button>
            </span>
          </p>
        )}
        {replaced.length > 0 && (
          <p className={styles.notice}>
            <Icon color='currentColor' icon='IconInfo' size={16} />
            {`Reemplaza ${replaced.map(schedule => {
              const existing = resolveRange(schedule.schHoSta, schedule.schHoEnd)
              return `${dayLabel(Number(schedule.schDay)).toLowerCase()} (${formatTimeOfDay(existing?.start ?? 0)} – ${formatTimeOfDay(existing?.end ?? 0)})`
            }).join(', ')}. Cada día admite un horario.`}
          </p>
        )}
        {(touched || conflict !== null) && errorText !== null && (
          <p className={styles.error} role='alert'>
            <Icon color='currentColor' icon='IconWarning' size={16} />
            {errorText}
          </p>
        )}
        {error !== null && error !== '' && (
          <p className={styles.error} role='alert'>
            <Icon color='currentColor' icon='IconWarning' size={16} />
            {error}
          </p>
        )}

        <div className={styles.actions}>
          {onCloseDays !== undefined && closable.length > 0 && (
            <Button
              destructive
              disabled={saving}
              onClick={() => onCloseDays(closable)}
              size='small'
              type='button'
            >
              {closable.length === 1 ? `Cerrar el ${dayLabel(closable[0]).toLowerCase()}` : 'Cerrar estos días'}
            </Button>
          )}
          <span className={styles.spacer} />
          <Button disabled={saving} onClick={onHide} type='button'>Cancelar</Button>
          <Button aria-disabled={!canSave || undefined} loading={saving} primary type='submit'>
            Guardar
          </Button>
        </div>
      </form>
    </AwesomeModal>
  )
}
