'use client'

import React, { useState } from 'react'
import { PatternFormat } from '../PatternFormat'
import { Icon } from '../../../atoms'
import { getGlobalStyle } from '../../../../utils'
import styles from './styles.module.css'

/** Hora completa y válida en formato 24h (HH:MM). */
const COMPLETE_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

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
  onChange = (event) => event
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false)

  /**
   * Evita que el input pierda el foco al presionar sobre la lista (opción o
   * barra de scroll): así el blur no la cierra antes de registrar la selección.
   */
  const keepInputFocus = (event: React.MouseEvent<HTMLElement>): void => {
    event.preventDefault()
  }

  const handleSelect = (time: string): void => {
    onSelected(time)
    setShowSuggestions(false)
  }

  return (
    <div className={styles.container} style={{ width }}>
      <PatternFormat
        format="##:##"
        value={value ?? '0000'}
        type="text"
        disabled={disabled}
        defaultValue={placeholder ?? '00:00'}
        placeholder={placeholder ?? '00:00'}
        onFocus={() => setShowSuggestions(true)}
        onClick={() => setShowSuggestions(true)}
        onBlur={() => setShowSuggestions(false)}
        className={styles.input}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
          if (event === null) return
          onChange(event)
          // Una hora escrita a mano se confirma en cuanto está completa y es válida.
          const typed = event.target.value
          if (COMPLETE_TIME_PATTERN.test(typed) && typed !== value) onSelected(typed)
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
              aria-selected={time === value}
              className={time === value ? styles.selected : undefined}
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
