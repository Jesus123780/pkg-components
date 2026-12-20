import React from 'react'

import styles from './styles.module.css'

export type ProgressMeterTone = 'neutral' | 'success' | 'warning'

export interface ProgressMeterProps {
  /** Qué se mide («Facturación»). También es el nombre accesible de la barra. */
  label: string
  /** Avance logrado; negativos o no finitos cuentan como 0. */
  value: number
  /** Meta del avance. Con 0 la barra queda vacía y no muestra porcentaje. */
  max: number
  /** Texto bajo la barra («3 de 10 unidades facturadas»). También se usa como aria-valuetext. */
  caption?: string
  /** Contenido a la derecha del título (un monto, un enlace). Por defecto, el porcentaje. */
  aside?: React.ReactNode
  /** neutral mientras avanza; success al completarse si `completeTone` lo indica. */
  tone?: ProgressMeterTone
  /** Tono al llegar al 100 % (por defecto success). */
  completeTone?: ProgressMeterTone
  className?: string
}

const safe = (value: number): number => Number.isFinite(value) && value > 0 ? value : 0

/**
 * Avance hacia una meta (facturado de lo facturable, pagado de lo adeudado…). Distinto de
 * SegmentedProgress, que reparte un total entre estados. El porcentaje se trunca: nunca marca
 * 100 % sin estar completo.
 */
export const ProgressMeter: React.FC<ProgressMeterProps> = ({
  label,
  value,
  max,
  caption,
  aside,
  tone = 'neutral',
  completeTone = 'success',
  className
}) => {
  const goal = safe(max)
  const done = Math.min(safe(value), goal)
  const percent = goal > 0 ? Math.floor((done / goal) * 100) : 0
  const complete = goal > 0 && done >= goal
  const appliedTone = complete ? completeTone : tone
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <div className={styles.head}>
        <span className={styles.label}>{label}</span>
        <span className={styles.aside}>{aside ?? (goal > 0 ? `${percent} %` : null)}</span>
      </div>
      <div
        aria-label={label}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={percent}
        aria-valuetext={caption != null && caption !== '' ? `${percent} %: ${caption}` : `${percent} %`}
        className={styles.track}
        role='progressbar'
      >
        {percent > 0 && <span className={`${styles.fill} ${styles[appliedTone]}`} data-tone={appliedTone} style={{ width: `${percent}%` }} />}
      </div>
      {Boolean(caption) && <span className={styles.caption}>{caption}</span>}
    </div>
  )
}
