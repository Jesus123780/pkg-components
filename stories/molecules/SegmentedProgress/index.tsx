import React from 'react'

import type { StatusTone } from '../../atoms/StatusTag'
import styles from './styles.module.css'

export interface ProgressSegment {
  /** Clave estable (React key). */
  id: string
  label: string
  /** Cantidad del segmento; negativos o no finitos cuentan como 0. */
  value: number
  /** Mismo vocabulario semántico de StatusTag (success, review, refunded…). */
  tone: StatusTone
  /** Texto del valor en la leyenda (p. ej. «10 u.» o un monto). Por defecto, el número. */
  display?: React.ReactNode
  /** Ayuda corta bajo el valor en la leyenda. */
  hint?: React.ReactNode
}

export interface SegmentedProgressProps {
  /** Nombre accesible del gráfico («Estado de las 10 unidades recibidas»). */
  label: string
  segments: readonly ProgressSegment[]
  /** Total de referencia. Por defecto, la suma de los segmentos. Si es mayor, el resto queda vacío. */
  total?: number
  /** Oculta la leyenda (p. ej. en una celda de tabla). */
  hideLegend?: boolean
  className?: string
}

const safe = (value: number): number => Number.isFinite(value) && value > 0 ? value : 0

/**
 * Barra apilada con leyenda: reparte un total entre estados (facturado, devuelto, pendiente…).
 * Cada segmento lleva su texto en la leyenda: el color no es la única señal.
 */
export const SegmentedProgress: React.FC<SegmentedProgressProps> = ({
  label,
  segments,
  total,
  hideLegend = false,
  className
}) => {
  const sum = segments.reduce((acc, segment) => acc + safe(segment.value), 0)
  const base = Math.max(safe(total ?? 0), sum)
  const summary = segments.map(segment => `${segment.label}: ${typeof segment.display === 'string' ? segment.display : safe(segment.value)}`).join(', ')
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <div aria-label={`${label}. ${summary}`} className={styles.track} role='img'>
        {base > 0 && segments.map(segment => {
          const width = (safe(segment.value) / base) * 100
          if (width === 0) { return null }
          return <span className={`${styles.segment} ${styles[segment.tone]}`} data-tone={segment.tone} key={segment.id} style={{ width: `${width}%` }} />
        })}
      </div>
      {!hideLegend && (
        <ul aria-hidden='true' className={styles.legend}>
          {segments.map(segment => (
            <li className={styles.item} key={segment.id}>
              <span className={`${styles.dot} ${styles[segment.tone]}`} />
              <span className={styles.text}>
                <span className={styles.itemLabel}>{segment.label}</span>
                <span className={styles.value}>{segment.display ?? safe(segment.value)}</span>
                {Boolean(segment.hint) && <span className={styles.hint}>{segment.hint}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
