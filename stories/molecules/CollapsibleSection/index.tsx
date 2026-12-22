import React, { useId, useState } from 'react'

import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

export interface CollapsibleSectionProps {
  /** Título visible del encabezado (también nombra la región). */
  title: string
  /** Línea secundaria bajo el título. */
  subtitle?: React.ReactNode
  /** Nombre de un icono de `Icon`, o un nodo propio (p. ej. un SVG), mostrado en el recuadro del encabezado. */
  icon?: React.ReactNode
  /** `plain`: sin borde ni fondo, para filas de una lista dentro de una tarjeta. Por defecto `card`. */
  appearance?: 'card' | 'plain'
  /** Resumen a la derecha, visible solo con la sección plegada (p. ej. «3/8», nombre del cliente). */
  summary?: React.ReactNode
  /** Controles junto al encabezado, fuera del botón (p. ej. un interruptor): no pliegan la sección. */
  actions?: React.ReactNode
  /** Estado inicial sin control externo. Por defecto plegada. */
  defaultOpen?: boolean
  /** Estado controlado. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** `compact`: encabezado y cuerpo con menos relleno, para columnas de formularios densos. */
  density?: 'default' | 'compact'
  /** Nivel del encabezado que envuelve al botón. */
  headingLevel?: 2 | 3 | 4
  className?: string
  children: React.ReactNode
}

/**
 * Sección plegable con encabezado accesible (botón dentro de un encabezado, `aria-expanded`/
 * `aria-controls`), resumen al plegar y animación de altura sin medir el DOM. El contenido plegado
 * queda `inert`: no recibe foco ni lectores de pantalla.
 */
export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  subtitle,
  icon,
  appearance = 'card',
  summary,
  actions,
  defaultOpen = false,
  open,
  onOpenChange,
  density = 'default',
  headingLevel = 3,
  className,
  children
}) => {
  const titleId = useId()
  const bodyId = useId()
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isOpen = open ?? internalOpen
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'

  const toggle = (): void => {
    const next = !isOpen
    if (open === undefined) setInternalOpen(next)
    onOpenChange?.(next)
  }

  return (
    <section
      className={[styles.section, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      data-open={isOpen}
      data-density={density}
      data-appearance={appearance}
    >
      <div className={styles.header}>
        <Heading className={styles.heading}>
          <button
            type='button'
            className={styles.toggle}
            aria-expanded={isOpen}
            aria-controls={bodyId}
            onClick={toggle}
          >
            {icon != null && icon !== '' && (
              <span className={styles.icon} aria-hidden='true'>
                {typeof icon === 'string' ? <Icon icon={icon} size={16} /> : icon}
              </span>
            )}
            <span className={styles.copy}>
              <span id={titleId} className={styles.title}>{title}</span>
              {subtitle != null && subtitle !== '' && <span className={styles.subtitle}>{subtitle}</span>}
            </span>
            {summary != null && summary !== '' && (
              <span className={styles.summary} aria-hidden={isOpen}>{summary}</span>
            )}
            <span className={styles.chevron} aria-hidden='true'><Icon icon='IconArrowBottom' size={12} /></span>
          </button>
        </Heading>
        {actions != null && <div className={styles.actions}>{actions}</div>}
      </div>

      <div id={bodyId} className={styles.collapse} inert={!isOpen} aria-hidden={!isOpen}>
        <div className={styles.collapseInner}>
          <div className={styles.body}>{children}</div>
        </div>
      </div>
    </section>
  )
}

export default CollapsibleSection
