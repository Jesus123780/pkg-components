'use client'

import React, { useId, useRef } from 'react'

import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

export interface OptionCard<V extends string = string> {
  value: V
  title: string
  description?: string
  /** Nombre de un icono de pkg-components. */
  icon?: string
  /** Etiqueta corta junto al título, p. ej. «Sugerido». */
  badge?: string
  disabled?: boolean
}

export interface OptionCardsProps<V extends string = string> {
  /** Pregunta o nombre del grupo. */
  label: string
  options: ReadonlyArray<OptionCard<V>>
  /** `null`: sin respuesta todavía. */
  value: V | null
  onChange: (value: V) => void
  /** Texto de ayuda bajo la pregunta. */
  hint?: string
  /** Prefijo de los id internos (por defecto se genera). */
  name?: string
  disabled?: boolean
  /**
   * `choice` (por defecto): selección que se puede cambiar, con marca de elegida.
   * `launch`: primera pregunta de un flujo; tarjetas a todo el ancho que avanzan al pulsarlas (botones, no radios).
   */
  variant?: 'choice' | 'launch'
  className?: string
}

/**
 * Selección única entre pocas opciones que necesitan explicarse (icono, título y descripción).
 * Patrón radiogroup: un tabulador para el grupo, flechas para moverse y elegir. Para opciones de una palabra
 * usa SegmentedControl. Con `variant='launch'` cada tarjeta es un botón: moverse con el teclado no elige.
 */
export const OptionCards = <V extends string = string>({
  label,
  options,
  value,
  onChange,
  hint,
  name,
  disabled = false,
  variant = 'choice',
  className
}: OptionCardsProps<V>): React.ReactElement => {
  const generated = useId()
  const uid = name ?? generated
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const isOff = (option: OptionCard<V>): boolean => disabled || option.disabled === true
  const selectedIndex = options.findIndex(option => option.value === value)
  const firstEnabled = Math.max(0, options.findIndex(option => !isOff(option)))
  const focusIndex = selectedIndex >= 0 && !isOff(options[selectedIndex]) ? selectedIndex : firstEnabled

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    for (let hop = 1; hop <= options.length; hop += 1) {
      const next = (index + step * hop + options.length * hop) % options.length
      if (!isOff(options[next])) {
        onChange(options[next].value)
        refs.current[next]?.focus()
        return
      }
    }
  }

  const launch = variant === 'launch'

  return (
    <div className={[styles.root, launch && styles.launch, className].filter(Boolean).join(' ')}>
      <span className={styles.label} id={`${uid}-label`}>{label}</span>
      {hint != null && <span className={styles.hint} id={`${uid}-hint`}>{hint}</span>}
      <div
        aria-describedby={hint != null ? `${uid}-hint` : undefined}
        aria-labelledby={`${uid}-label`}
        className={styles.grid}
        role={launch ? 'group' : 'radiogroup'}
      >
        {options.map((option, index) => {
          const selected = index === selectedIndex
          return (
            <button
              aria-checked={launch ? undefined : selected}
              aria-describedby={option.description != null ? `${uid}-${option.value}-text` : undefined}
              aria-labelledby={`${uid}-${option.value}-title`}
              className={styles.card}
              data-selected={selected || undefined}
              disabled={isOff(option)}
              key={option.value}
              onClick={() => { if (launch || !selected) onChange(option.value) }}
              onKeyDown={launch ? undefined : event => { onKeyDown(event, index) }}
              ref={element => { refs.current[index] = element }}
              role={launch ? undefined : 'radio'}
              tabIndex={launch || index === focusIndex ? 0 : -1}
              type='button'
            >
              {option.icon != null && <span aria-hidden='true' className={styles.icon}><Icon color='currentColor' icon={option.icon} size={launch ? 36 : 20} /></span>}
              <span className={styles.body}>
                <span className={styles.title} id={`${uid}-${option.value}-title`}>
                  {option.title}
                  {option.badge != null && <span className={styles.badge}>{option.badge}</span>}
                </span>
                {option.description != null && <span className={styles.description} id={`${uid}-${option.value}-text`}>{option.description}</span>}
              </span>
              {!launch && <span aria-hidden='true' className={styles.check}><Icon color='currentColor' icon='IconMiniCheck' size={10} /></span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
