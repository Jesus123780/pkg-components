'use client'

import React, { useState } from 'react'
import { PatternFormat } from '../PatternFormat'
import { Icon } from '../../../atoms'
import { getGlobalStyle } from '../../../../utils'
import { markEscapeConsumed } from '../../../../utils/overlayStack'
import styles from './styles.module.css'

/** Hora completa y válida en formato 24h (HH:MM). */
const COMPLETE_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
/** Con segundos (HH:MM:SS). */
const COMPLETE_TIME_SECONDS_PATTERN = /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/

const DAY_SECONDS = 86_400
const pad2 = (value: number): string => String(value).padStart(2, '0')

/** Segundos de una hora `HH:MM[:SS]`; `24:00[:00]` solo con `allowEndOfDay`. */
const toSeconds = (text: string, allowEndOfDay: boolean): number | null => {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(text)
  if (match === null) return null
  const [h, m, s] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)]
  if (h === 24 && m === 0 && s === 0) return allowEndOfDay ? DAY_SECONDS : null
  if (h > 23 || m > 59 || s > 59) return null
  return (h * 3600) + (m * 60) + s
}

const fromSeconds = (total: number, withSeconds: boolean): string => {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return withSeconds ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(h)}:${pad2(m)}`
}

interface InputTimeHoursProps {
  times?: string[]
  width?: string
  value?: string
  placeholder?: string
  info?: string | null
  disabled?: boolean
  error?: boolean
  onSelected?: (time: string) => void
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
  /** Precisión de segundos: formato HH:MM:SS. */
  withSeconds?: boolean
  /** Acepta 24:00 como fin del día (solo para horas de cierre). */
  allowEndOfDay?: boolean
  /** Minutos que suman o restan las flechas arriba/abajo (Mayús: una hora). Sin valor, las flechas no cambian la hora. */
  stepMinutes?: number
  ariaLabel?: string
  id?: string
}

export const InputTimeHours: React.FC<InputTimeHoursProps> = ({
  times = [],
  width,
  value,
  placeholder,
  info = '',
  error,
  disabled = false,
  onSelected = (time) => time ?? '',
  onChange = (event) => event,
  withSeconds = false,
  allowEndOfDay = false,
  stepMinutes,
  ariaLabel,
  id
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false)
  const format = withSeconds ? '##:##:##' : '##:##'
  const emptyText = withSeconds ? '00:00:00' : '00:00'

  /** Normaliza la hora tecleada: completa y válida, o null. */
  const completeValue = (typed: string): string | null => {
    if (allowEndOfDay && (typed === '24:00' || typed === '24:00:00')) return typed
    if (withSeconds) return COMPLETE_TIME_SECONDS_PATTERN.test(typed) ? typed : null
    return COMPLETE_TIME_PATTERN.test(typed) ? typed : null
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') {
      // Con la lista abierta, Escape solo la cierra: el modal contenedor sigue abierto.
      if (showSuggestions) {
        event.preventDefault()
        markEscapeConsumed()
        setShowSuggestions(false)
      }
      return
    }
    if (stepMinutes === undefined || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    event.preventDefault()
    const current = toSeconds(value ?? '', allowEndOfDay) ?? 0
    const step = (event.shiftKey ? 60 : Math.max(1, stepMinutes)) * 60
    const max = allowEndOfDay ? DAY_SECONDS : DAY_SECONDS - 1
    const direction = event.key === 'ArrowUp' ? 1 : -1
    // Ajusta al múltiplo del intervalo antes de avanzar (08:07 + 15 min = 08:15).
    const aligned = direction > 0 ? (Math.floor(current / step) + 1) * step : (Math.ceil(current / step) - 1) * step
    const next = Math.max(0, Math.min(max, aligned))
    onSelected(fromSeconds(next, withSeconds))
  }

  /**
   * Evita que el input pierda el foco al presionar sobre la lista (opción o
   * barra de scroll): así el blur no la cierra antes de registrar la selección.
   */
  const keepInputFocus = (event: React.MouseEvent<HTMLElement>): void => {
    event.preventDefault()
  }

  const handleSelect = (time: string): void => {
    onSelected(withSeconds && /^\d{2}:\d{2}$/.test(time) ? `${time}:00` : time)
    setShowSuggestions(false)
  }

  return (
    <div className={styles.container} style={{ width }}>
      <PatternFormat
        format={format}
        value={value ?? '0000'}
        type="text"
        id={id}
        aria-label={ariaLabel}
        aria-invalid={error === true || undefined}
        disabled={disabled}
        defaultValue={placeholder ?? emptyText}
        placeholder={placeholder ?? emptyText}
        onKeyDown={handleKeyDown}
        onFocus={() => setShowSuggestions(true)}
        onClick={() => setShowSuggestions(true)}
        onBlur={() => setShowSuggestions(false)}
        className={styles.input}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
          if (event === null) return
          onChange(event)
          // Una hora escrita a mano se confirma en cuanto está completa y es válida.
          const typed = completeValue(event.target.value)
          if (typed !== null && typed !== value) onSelected(typed)
        }}
      />
      {info !== '' && <>
        <Icon
          color={getGlobalStyle('--color-icons-warning')}
          icon='IconInfo'
          size={15}
        /> <span style={{
          fontSize: getGlobalStyle('--font-size-2xs')
        }} >
          {info}
        </span></>}
      {showSuggestions && (
        <ul
          className={styles.suggestions}
          role='listbox'
          onMouseDown={keepInputFocus}
          onClick={(event) => event.stopPropagation()}
        >
          {times.map((time) => (
            <li
              key={time}
              role='option'
              aria-selected={time === value || `${time}:00` === value}
              className={time === value || `${time}:00` === value ? styles.selected : undefined}
              onClick={() => handleSelect(time)}
            >
              {time}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
