'use client'

import React from 'react'

import { getZonedNow, formatTimeOfDay } from './scheduleTime'
import { useNow } from './scheduleClock'
import styles from './styles.module.css'

interface CurrentTimeIndicatorProps {
  timeZone: string
  /** Píxeles por segundo de la escala actual. */
  pxPerSecond: number
  /** `line`: línea y punto dentro de la columna de hoy; `label`: hora en la columna de horas. */
  variant: 'line' | 'label'
}

/**
 * Indicador de hora actual. Es el único elemento de la cuadrícula que se actualiza cada segundo:
 * la posición se recalcula desde el reloj real (segundos del día en la zona del comercio) y se
 * aplica con transform para no provocar layout en el resto de la cuadrícula.
 */
export const CurrentTimeIndicator: React.FC<CurrentTimeIndicatorProps> = ({ timeZone, pxPerSecond, variant }) => {
  const now = useNow()
  const { secondsOfDay } = getZonedNow(now, timeZone)
  const style = { transform: `translate3d(0, ${(secondsOfDay * pxPerSecond).toFixed(2)}px, 0)` }
  if (variant === 'label') {
    return (
      <div aria-hidden='true' className={styles.nowLabel} style={style}>
        <span>{formatTimeOfDay(secondsOfDay, { seconds: false })}</span>
      </div>
    )
  }
  return (
    <div
      aria-label={`Hora actual ${formatTimeOfDay(secondsOfDay, { seconds: true })}`}
      className={styles.nowLine}
      data-testid='current-time-indicator'
      role='img'
      style={style}
    >
      <span className={styles.nowDot} />
    </div>
  )
}
