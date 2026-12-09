'use client'

import React, { useRef } from 'react'

import styles from './styles.module.css'

export type StepsNavStatus = 'current' | 'completed' | 'pending' | 'blocked' | 'error'

export interface StepsNavProps {
  /** Títulos de los pasos, en orden. */
  steps: readonly string[]
  /** Paso en pantalla. */
  active: number
  /** Estado de cada paso; sin valor se deduce (anteriores completados, siguientes pendientes). */
  statuses?: readonly StepsNavStatus[]
  /**
   * Se llama al elegir un paso distinto del actual, también si está bloqueado:
   * quien lo usa decide si navega o explica por qué no.
   */
  onSelect?: (index: number) => void
  /** Bloquea toda la navegación (p. ej. mientras se guarda). */
  busy?: boolean
  ariaLabel?: string
  className?: string
}

const STATUS_TEXT: Record<StepsNavStatus, string> = {
  current: 'paso actual',
  completed: 'completado',
  pending: 'pendiente',
  blocked: 'bloqueado',
  error: 'con errores'
}

const CheckIcon = (): React.ReactElement => (
  <svg viewBox='0 0 16 16' width='12' height='12' aria-hidden='true'>
    <path d='m3.5 8.5 3 3 6-7' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
  </svg>
)

const AlertIcon = (): React.ReactElement => (
  <svg viewBox='0 0 16 16' width='12' height='12' aria-hidden='true'>
    <path d='M8 4v5M8 11.5v.5' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' />
  </svg>
)

const LockIcon = (): React.ReactElement => (
  <svg viewBox='0 0 16 16' width='12' height='12' aria-hidden='true'>
    <path d='M5 7V5.5a3 3 0 0 1 6 0V7m-7 0h8v6H4z' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' />
  </svg>
)

const defaultStatus = (index: number, active: number): StepsNavStatus =>
  index === active ? 'current' : index < active ? 'completed' : 'pending'

/**
 * Encabezado de un flujo por pasos: cada paso es un botón navegable que
 * muestra su estado (actual, completado, pendiente, bloqueado o con errores).
 * Teclado: Tab entra al grupo; ← → Inicio y Fin mueven el foco; Enter o Espacio eligen.
 */
export const StepsNav: React.FC<StepsNavProps> = ({
  steps,
  active,
  statuses,
  onSelect,
  busy = false,
  ariaLabel = 'Pasos',
  className
}) => {
  const buttons = useRef<Array<HTMLButtonElement | null>>([])

  const focusStep = (index: number): void => {
    const next = Math.max(0, Math.min(steps.length - 1, index))
    buttons.current[next]?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: steps.length - 1
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    focusStep(target)
  }

  return (
    <nav aria-label={ariaLabel} className={className === undefined ? styles.nav : `${styles.nav} ${className}`}>
      <ol className={styles.list} style={{ '--steps-count': steps.length, '--steps-active': active } as React.CSSProperties}>
        {steps.map((title, index) => {
          const status = statuses?.[index] ?? defaultStatus(index, active)
          const isCurrent = index === active
          const blocked = status === 'blocked'
          return (
            <li key={title} className={styles.item}>
              <button
                ref={(node) => { buttons.current[index] = node }}
                type='button'
                className={styles.step}
                data-status={status}
                data-current={isCurrent || undefined}
                aria-current={isCurrent ? 'step' : undefined}
                aria-disabled={blocked || busy || undefined}
                aria-label={`Paso ${index + 1} de ${steps.length}: ${title}, ${STATUS_TEXT[status]}`}
                // Un solo punto de tabulación: el paso actual. El resto se alcanza con las flechas.
                tabIndex={isCurrent ? 0 : -1}
                onClick={() => {
                  if (busy || isCurrent) return
                  onSelect?.(index)
                }}
                onKeyDown={(event) => { onKeyDown(event, index) }}
              >
                <span className={styles.marker} aria-hidden='true'>
                  {status === 'completed'
                    ? <CheckIcon />
                    : status === 'error'
                      ? <AlertIcon />
                      : blocked
                        ? <LockIcon />
                        : index + 1}
                </span>
                <span className={styles.title}>{title}</span>
              </button>
            </li>
          )
        })}
        <span className={styles.slider} aria-hidden='true' />
      </ol>
    </nav>
  )
}
