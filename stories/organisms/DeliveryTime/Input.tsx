'use client'

import React, {
  type ChangeEvent,
  type FC,
  type KeyboardEventHandler,
  useId
} from 'react'

import styles from './styles.module.css'

interface TimeInputProps {
  value?: number | string | null
  onChange?: (value: number | null) => void
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
}

export const isValidDeliveryTime = (value: TimeInputProps['value']): boolean => {
  const minutes = Number(value)
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 60
}

export const TimeInput: FC<TimeInputProps> = ({ value, onChange, onKeyDown }) => {
  const id = useId()
  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const inputValue = event.target.value

    if (inputValue === '') {
      onChange?.(null)
      return
    }
    if (isValidDeliveryTime(inputValue)) onChange?.(Number(inputValue))
  }

  return (
    <div className={styles.inputContainer}>
      <label className={styles.label} htmlFor={id}>Tiempo estimado</label>
      <div className={styles.control}>
        <input
          aria-describedby={`${id}-help`}
          className={styles.inputField}
          id={id}
          inputMode='numeric'
          max={60}
          min={1}
          onChange={handleChange}
          onKeyDown={onKeyDown}
          placeholder='Ej. 30'
          required
          step={1}
          type='number'
          value={isValidDeliveryTime(value) ? value ?? '' : ''}
        />
        <span aria-hidden='true' className={styles.unit}>min</span>
      </div>
      <p className={styles.helper} id={`${id}-help`}>Entre 1 y 60 minutos.</p>
    </div>
  )
}

TimeInput.displayName = 'TimeInput'
