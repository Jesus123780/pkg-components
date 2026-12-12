'use client'

import React, { useEffect, useState } from 'react'

import { ToggleSwitch } from '../../molecules/ToggleSwitch'
import styles from './styles.module.css'
import type {
  SettingsFieldSchema,
  SettingsFieldStatus,
  SettingsValue,
  SettingsValues
} from './types'

export interface SettingsFieldProps {
  field: SettingsFieldSchema
  value: SettingsValue | undefined
  values: SettingsValues
  status?: SettingsFieldStatus
  readOnly?: boolean
  /** Value differs from the default (shows a subtle marker). */
  customized?: boolean
  onChange: (key: string, value: SettingsValue) => void
}

const STATUS_COPY: Record<SettingsFieldStatus, string> = {
  idle: '',
  saving: 'Guardando…',
  saved: 'Guardado',
  error: 'No se guardó'
}

const clamp = (value: number, min?: number, max?: number): number => {
  let next = value
  if (typeof min === 'number') next = Math.max(min, next)
  if (typeof max === 'number') next = Math.min(max, next)
  return next
}

/**
 * Single setting row. Discrete controls (toggle, select, segmented, color, time)
 * commit immediately; free-text controls (text, textarea, number) keep a local
 * draft and commit on blur / Enter to avoid one write per keystroke.
 */
export const SettingsField: React.FC<SettingsFieldProps> = ({
  field,
  value,
  values,
  status = 'idle',
  readOnly = false,
  customized = false,
  onChange
}) => {
  const id = `setting-${field.key}`
  const disabled = readOnly || Boolean(field.disabledWhen?.(values))
  const [draft, setDraft] = useState<string>(value == null ? '' : String(value))

  useEffect(() => {
    setDraft(value == null ? '' : String(value))
  }, [value])

  const commitDraft = (): void => {
    if (field.type === 'number') {
      const parsed = Number(draft)
      if (draft.trim() === '' || Number.isNaN(parsed)) {
        setDraft(value == null ? '' : String(value))
        return
      }
      const next = clamp(parsed, field.min, field.max)
      setDraft(String(next))
      if (next !== value) onChange(field.key, next)
      return
    }
    const next = draft.trim()
    if (next !== (value ?? '')) onChange(field.key, next)
  }

  /**
   * Controles discretos: solo guarda si el valor difiere del guardado. Evita escrituras fantasma
   * (p. ej. React 19 re-emite `change` al hidratar un control que el navegador restauró).
   */
  const commitDiscrete = (next: string): void => {
    if (next !== (value == null ? '' : String(value))) onChange(field.key, next)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') event.currentTarget.blur()
    if (event.key === 'Escape') {
      setDraft(value == null ? '' : String(value))
      event.currentTarget.blur()
    }
  }

  const renderControl = (): React.ReactNode => {
    switch (field.type) {
      case 'toggle':
        return (
          <ToggleSwitch
            checked={Boolean(value)}
            disabled={disabled}
            id={id}
            onChange={(checked) => onChange(field.key, checked)}
            successColor='green'
          />
        )

      case 'select':
        return (
          <select
            autoComplete='off'
            className={styles.input}
            disabled={disabled}
            id={id}
            onChange={(event) => commitDiscrete(event.target.value)}
            value={value == null ? '' : String(value)}
          >
            {/* Sin valor guardado: opción vacía para no simular la primera opción como elegida. */}
            {field.placeholder != null && (value == null || value === '') && (
              <option disabled value=''>
                {field.placeholder}
              </option>
            )}
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )

      case 'segmented':
        return (
          <div aria-labelledby={`${id}-label`} className={styles.segmented} role='radiogroup'>
            {(field.options ?? []).map((option) => {
              const selected = String(value) === option.value
              return (
                <button
                  aria-checked={selected}
                  className={styles.segment}
                  data-selected={selected}
                  disabled={disabled}
                  key={option.value}
                  onClick={() => { if (!selected) onChange(field.key, option.value) }}
                  role='radio'
                  type='button'
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        )

      case 'color':
        return (
          <input
            autoComplete='off'
            className={styles.color}
            disabled={disabled}
            id={id}
            onChange={(event) => commitDiscrete(event.target.value)}
            type='color'
            value={typeof value === 'string' && value ? value : '#000000'}
          />
        )

      case 'time':
        return (
          <input
            autoComplete='off'
            className={styles.input}
            disabled={disabled}
            id={id}
            onChange={(event) => commitDiscrete(event.target.value)}
            type='time'
            value={value == null ? '' : String(value)}
          />
        )

      case 'textarea':
        return (
          <textarea
            className={`${styles.input} ${styles.textarea}`}
            disabled={disabled}
            id={id}
            maxLength={field.maxLength}
            onBlur={commitDraft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={field.placeholder}
            rows={3}
            value={draft}
          />
        )

      case 'number':
      case 'text':
      default:
        return (
          <div className={styles.inputWrap}>
            <input
              autoComplete='off'
              className={styles.input}
              disabled={disabled}
              id={id}
              inputMode={field.type === 'number' ? 'decimal' : undefined}
              max={field.max}
              maxLength={field.maxLength}
              min={field.min}
              onBlur={commitDraft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={field.placeholder}
              step={field.step}
              type={field.type === 'number' ? 'number' : 'text'}
              value={draft}
            />
            {field.suffix && <span className={styles.suffix}>{field.suffix}</span>}
          </div>
        )
    }
  }

  const stacked = field.type === 'textarea' || field.type === 'segmented'

  return (
    <div className={styles.field} data-disabled={disabled} data-stacked={stacked}>
      <div className={styles.fieldText}>
        <label className={styles.label} htmlFor={id} id={`${id}-label`}>
          {field.label}
          {customized && <span aria-hidden='true' className={styles.customDot} title='Personalizado' />}
        </label>
        {(field.description || field.descriptionLink) && (
          <p className={styles.description}>
            {field.description}
            {field.descriptionLink && <>{field.description ? ' ' : ''}<a href={field.descriptionLink.href}>{field.descriptionLink.label}</a></>}
          </p>
        )}
      </div>
      <div className={styles.control}>
        {renderControl()}
        <span aria-live='polite' className={styles.status} data-status={status}>
          {STATUS_COPY[status]}
        </span>
      </div>
    </div>
  )
}
