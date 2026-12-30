'use client'

import React, { useEffect, useRef } from 'react'

import { getNumberLocale } from '../../../utils/numberLocale'
import { Icon } from '../../atoms'
import styles from './styles.module.css'

export interface SegmentedOption<V extends string = string> {
  value: V
  label: string
  /** Nombre de ícono del sistema (opcional). */
  icon?: string
  /** Texto de ayuda nativo (atributo `title`). */
  hint?: string
  /** Contador opcional (p. ej. registros por estado); se omite si es null/undefined. */
  count?: number | null
  /** No se puede elegir (p. ej. un detalle que no cabe en el periodo); `hint` explica por qué. */
  disabled?: boolean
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
  /** Barra de segmentos iguales, fichas en varias líneas, filtros subrayados en una fila desplazable o botones unidos con la marcada rellena. */
  variant?: 'segmented' | 'chips' | 'underline' | 'solid'
  /** `sm`: opciones de 32 px para barras de herramientas densas (tablas, widgets). Por defecto `md`. */
  size?: 'sm' | 'md'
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
  size = 'md',
  disabled = false,
  className
}: SegmentedControlProps<V>): React.ReactElement => {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = options.findIndex(option => option.value === value)
  const focusIndex = selectedIndex >= 0 ? selectedIndex : 0

  // Al restaurar un filtro desde la URL se desplaza únicamente la barra, nunca la página.
  useEffect(() => {
    if (variant !== 'underline') return
    const item = refs.current[focusIndex]
    if (item == null) return
    const group = item.parentElement
    if (group == null || group.scrollWidth <= group.clientWidth) return
    const bounds = group.getBoundingClientRect()
    const rect = item.getBoundingClientRect()
    if (rect.left < bounds.left) group.scrollLeft += rect.left - bounds.left
    else if (rect.right > bounds.right) group.scrollLeft += rect.right - bounds.right
  }, [focusIndex, variant, options])

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!forward && !backward && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const step = event.key === 'Home' || forward ? 1 : -1
    let next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + step + options.length) % options.length
    // Las opciones no disponibles se saltan; una vuelta completa sin otra opción no cambia nada.
    for (let tries = 0; options[next].disabled === true && tries < options.length; tries += 1) next = (next + step + options.length) % options.length
    if (options[next].disabled === true) return
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      aria-describedby={ariaDescribedBy}
      aria-disabled={disabled || undefined}
      aria-label={ariaLabelledBy != null && ariaLabelledBy !== '' ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={[styles.group, className].filter(Boolean).join(' ')}
      data-size={size === 'sm' ? 'sm' : undefined}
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
            disabled={disabled || option.disabled}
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
            <span className={styles.label}>{option.label}</span>
            {option.count != null && <span aria-hidden='true' className={styles.count}>{option.count.toLocaleString(getNumberLocale())}</span>}
            {option.count != null && <span className={styles.srOnly}>{`, ${option.count}`}</span>}
          </button>
        )
      })}
    </div>
  )
}
