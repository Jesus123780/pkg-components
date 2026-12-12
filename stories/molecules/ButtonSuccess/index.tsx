'use client'

import React, { type CSSProperties } from 'react'

import { Text } from '../../atoms'

import styles from './styles.module.css'

export type ButtonSuccessPhase =
  | 'idle'
  | 'submitting'
  | 'processing'
  | 'awaiting-confirmation'
  | 'success'
  | 'error'

export interface ButtonSuccessProps {
  text?: string
  loading?: boolean
  finished?: boolean
  width?: number | string
  disabled?: boolean

  /** Estado real de la operación. */
  phase?: ButtonSuccessPhase

  /** Progreso real informado por el backend (0-100). */
  progress?: number

  /** Permite la transformación circular original. */
  collapseWhileWaiting?: boolean

  /**
   * Sin progreso real (`progress`), las fases pendientes no muestran porcentajes
   * simulados: el relleno indica actividad sin avance. Útil cuando el backend
   * solo informa "en curso" y "confirmado" (p. ej. registrar una venta).
   */
  indeterminate?: boolean

  /** Permite personalizar los mensajes de cada fase. */
  labels?: Partial<Record<ButtonSuccessPhase, string>>

  onClick?: () => void
}

const DEFAULT_LABELS: Record<ButtonSuccessPhase, string> = {
  idle: 'Confirmar',
  submitting: 'Enviando…',
  processing: 'Procesando…',
  'awaiting-confirmation': 'Confirmando…',
  success: '¡Completado!',
  error: 'Reintentar'
}

const PHASE_PROGRESS: Record<ButtonSuccessPhase, number> = {
  idle: 0,
  submitting: 25,
  processing: 65,
  'awaiting-confirmation': 92,
  success: 100,
  error: 0
}

const PENDING_PHASES: readonly ButtonSuccessPhase[] = [
  'submitting',
  'processing',
  'awaiting-confirmation'
]

interface ButtonSuccessStyles extends CSSProperties {
  '--button-progress': string
}

const resolvePhase = (
  phase?: ButtonSuccessPhase,
  loading?: boolean,
  finished?: boolean
): ButtonSuccessPhase => {
  if (phase !== undefined) {
    return phase
  }

  if (finished) {
    return 'success'
  }

  if (loading) {
    return 'processing'
  }

  return 'idle'
}

const resolveProgress = (
  phase: ButtonSuccessPhase,
  progress?: number
): number => {
  if (phase === 'success') {
    return 100
  }

  if (phase === 'idle' || phase === 'error') {
    return 0
  }

  if (
    typeof progress === 'number' &&
    Number.isFinite(progress)
  ) {
    // Una operación pendiente nunca debe mostrar
    // una confirmación visual del 100%.
    return Math.min(99, Math.max(0, progress))
  }

  return PHASE_PROGRESS[phase]
}

/**
 * Botón de confirmación asíncrona multifase.
 *
 * Su animación representa el estado de una operación,
 * pero nunca determina cuándo ha terminado.
 *
 * El estado success debe establecerse únicamente
 * cuando el backend confirme la operación.
 *
 * Compatible con las propiedades legacy:
 * loading y finished.
 */
export const ButtonSuccess: React.FC<ButtonSuccessProps> = ({
  text,
  loading = false,
  finished = false,
  width = 150,
  disabled = false,
  phase,
  progress,
  collapseWhileWaiting = true,
  indeterminate = false,
  labels,
  onClick
}) => {
  const currentPhase = resolvePhase(
    phase,
    loading,
    finished
  )

  const isPending = PENDING_PHASES.includes(currentPhase)
  const isSuccess = currentPhase === 'success'
  const isError = currentPhase === 'error'

  const isCollapsed =
    collapseWhileWaiting &&
    currentPhase === 'awaiting-confirmation'

  const isDisabled =
    disabled ||
    isPending ||
    isSuccess

  const hasRealProgress = typeof progress === 'number' && Number.isFinite(progress)
  const showIndeterminate = indeterminate && isPending && !hasRealProgress
  const currentProgress = showIndeterminate
    ? 100
    : resolveProgress(currentPhase, progress)

  const currentLabel =
    labels?.[currentPhase] ??
    (
      currentPhase === 'idle'
        ? text ?? DEFAULT_LABELS.idle
        : DEFAULT_LABELS[currentPhase]
    )

  const buttonStyles: ButtonSuccessStyles = {
    '--button-progress': `${currentProgress}%`
  }

  const handleClick = () => {
    if (isDisabled) {
      return
    }

    onClick?.()
  }

  return (
    <div
      className={styles.container}
      style={{ width }}
      data-phase={currentPhase}
    >
      <button
        type="button"
        className={styles.button}
        style={buttonStyles}
        data-phase={currentPhase}
        data-collapsed={isCollapsed}
        data-indeterminate={showIndeterminate ? 'true' : undefined}
        disabled={isDisabled}
        aria-busy={isPending}
        aria-label={currentLabel}
        onClick={handleClick}
      >
        {/* Relleno horizontal de izquierda a derecha. */}
        <span
          className={styles.progress}
          aria-hidden="true"
        />

        {/* Contenido principal. */}
        <span className={styles.content}>
          {isSuccess && (
            <svg
              className={styles.successIcon}
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 12.5L9.5 17L19 7"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="1"
              />
            </svg>
          )}

          {isError && (
            <svg
              className={styles.errorIcon}
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3 12a9 9 0 1 0 2.6-6.4L3 8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path
                d="M3 3v5h5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}

          <Text
            as="span"
            size="md"
            color="white"
            weight="bold"
            customColor="var(--button-foreground)"
            className={styles.text}
            truncate
          >
            {currentLabel}
          </Text>
        </span>

        {/* Solo aparece durante la transformación circular. */}
        <span
          className={styles.waitingIndicator}
          aria-hidden="true"
        >
          <span className={styles.spinner} />
        </span>
      </button>

      <span
        className={styles.srOnly}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {currentPhase !== 'idle' ? currentLabel : ''}
      </span>
    </div>
  )
}

ButtonSuccess.displayName = 'ButtonSuccess'
