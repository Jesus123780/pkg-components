'use client'

import React, { useRef } from 'react'

import { Icon } from '../../atoms'
import styles from './styles.module.css'

export interface SegmentedOption<V extends string = string> {
  value: V
  label: string
  /** Nombre de ícono del sistema (opcional). */
  icon?: string
  /** Texto de ayuda nativo (atributo `title`). */
  hint?: string
}

export interface SegmentedControlProps<V extends string = string> {
  options: ReadonlyArray<SegmentedOption<V>>
  /** `null`: ninguna opción marcada (p. ej. un valor libre fuera de las opciones). */
  value: V | null
  onChange: (value: V) => void
  /** Nombre accesible del grupo cuando no hay `ariaLabelledBy`. */
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaDescribedBy?: string
  /** Se aplica a la opción enfocable (la marcada o, si no hay, la primera): permite enfocar el grupo por id. */
  id?: string
  /** `segmented`: barra de ancho completo con segmentos iguales. `chips`: píldoras que se ajustan en varias líneas. */
  variant?: 'segmented' | 'chips'
  disabled?: boolean
  className?: string
}

/**
 * Selección única entre pocas opciones (patrón radiogroup): un solo tabulador para el grupo, flechas para
 * moverse y elegir, clic o Espacio para marcar.
 */
export const SegmentedControl = <V extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  id,
  variant = 'segmented',
  disabled = false,
  className
}: SegmentedControlProps<V>): React.ReactElement => {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = options.findIndex(option => option.value === value)
  const focusIndex = selectedIndex >= 0 ? selectedIndex : 0

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!forward && !backward) return
    event.preventDefault()
    const next = (index + (forward ? 1 : -1) + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      aria-describedby={ariaDescribedBy}
      aria-disabled={disabled || undefined}
      aria-label={ariaLabelledBy ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={[styles.group, className].filter(Boolean).join(' ')}
      data-variant={variant}
      role='radiogroup'
      style={variant === 'segmented' ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((option, index) => {
        const selected = index === selectedIndex
        return (
          <button
            aria-checked={selected}
            className={styles.option}
            data-selected={selected || undefined}
            disabled={disabled}
            id={index === focusIndex ? id : undefined}
            key={option.value}
            onClick={() => { if (!selected) onChange(option.value) }}
            onKeyDown={event => onKeyDown(event, index)}
            ref={element => { refs.current[index] = element }}
            role='radio'
            tabIndex={index === focusIndex ? 0 : -1}
            title={option.hint}
            type='button'
          >
            {option.icon != null && <Icon color='currentColor' icon={option.icon} size={16} />}
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
