import React from 'react'

import { Icon } from '../../atoms/Icon'
import type { StatusTone } from '../../atoms/StatusTag'
import styles from './styles.module.css'

export interface ActivityTimelineItem {
  /** Clave estable (React key). */
  id: string
  /** Nombre de un icono de pkg-components (IconInventory, IconArrowLeft…). */
  icon: string
  /** Tono semántico del marcador (mismo vocabulario que StatusTag). */
  tone: StatusTone
  /** Qué pasó («Entrada por recepción #1»). */
  title: React.ReactNode
  /** Detalle secundario (producto, fecha, nota). */
  meta?: React.ReactNode
  /** Valor a la derecha (cantidad con signo, monto). */
  aside?: React.ReactNode
  /** Acción contextual del evento (enlace al kardex, al documento…). */
  action?: React.ReactNode
}

export interface ActivityTimelineProps {
  items: readonly ActivityTimelineItem[]
  /** Nombre accesible de la lista («Movimientos de inventario»). */
  label: string
  /** compact: marcador y espacios menores, para paneles laterales. */
  density?: 'default' | 'compact'
  className?: string
}

/**
 * Línea de tiempo vertical con marcadores semánticos. Para historiales cortos de un documento
 * (movimientos de inventario, cambios de estado); el orden lo decide el consumidor.
 */
export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ items, label, density = 'default', className }) => (
  <ol aria-label={label} className={[styles.timeline, density === 'compact' ? styles.compact : null, className].filter(Boolean).join(' ')} data-density={density}>
    {items.map(item => (
      <li className={styles.item} key={item.id}>
        <span aria-hidden='true' className={`${styles.marker} ${styles[item.tone]}`}>
          <Icon color='currentColor' icon={item.icon} size={density === 'compact' ? 12 : 14} />
        </span>
        <div className={styles.body}>
          <div className={styles.head}>
            <span className={styles.title}>{item.title}</span>
            {item.aside !== undefined && <span className={styles.aside}>{item.aside}</span>}
          </div>
          {Boolean(item.meta) && <span className={styles.meta}>{item.meta}</span>}
          {Boolean(item.action) && <span className={styles.action}>{item.action}</span>}
        </div>
      </li>
    ))}
  </ol>
)
