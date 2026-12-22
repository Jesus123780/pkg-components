'use client'

import React, { useId } from 'react'

import { Icon } from '../../atoms/Icon'
import { Tooltip } from '../../atoms/Tooltip'
import { Skeleton } from '../Skeleton'
import styles from './styles.module.css'

/** Tono semántico. Úsalo solo cuando el valor lo amerite: un vencido en cero va en `neutral`. */
export type FinancialMetricTone = 'neutral' | 'positive' | 'warning' | 'danger' | 'info'

export interface FinancialMetricAction {
  /** Texto visible del acceso («Ver 3 vencidas»). */
  label: string
  onClick: () => void
  /**
   * Solo para accesos que activan un filtro: `true` marca la tarjeta como seleccionada (aria-pressed).
   * Omítelo en accesos de navegación.
   */
  pressed?: boolean
}

export interface FinancialMetricTrend {
  direction: 'up' | 'down' | 'flat'
  /** Texto completo de la comparación («+12 % vs. 1–19 nov»). */
  label: string
}

export interface FinancialMetricCardProps {
  label: string
  /** Importe ya formateado. Se muestra en una sola línea con cifras tabulares. */
  value: string
  /** Texto completo del importe si puede recortarse. Por defecto, `value`. */
  valueTitle?: string
  /**
   * Representación visual del importe (p. ej. `CounterAnimation`). `value` sigue siendo la fuente del título
   * y del texto accesible: el contenido debe anunciar el mismo importe. Hereda tamaño y color de la tarjeta.
   */
  valueContent?: React.ReactNode
  /** Nombre de un ícono de `Icon`. */
  icon?: string
  /** Qué representa el importe, en lenguaje del comerciante. */
  description?: React.ReactNode
  tone?: FinancialMetricTone
  /** `primary`: indicador protagonista. `compact`: indicador derivado o de apoyo. */
  emphasis?: 'primary' | 'secondary' | 'compact'
  /**
   * `lg`: tarjeta de tablero, con ícono de 20 px en un contenedor de 40 px, más aire e importe mayor.
   * Por defecto `md` (la tarjeta de siempre).
   */
  size?: 'md' | 'lg'
  /** Cómo se calcula. Se muestra en un tooltip accesible por teclado. */
  info?: string
  /** Convierte la tarjeta entera en un acceso (toda la superficie es clicable). */
  action?: FinancialMetricAction
  /** Comparación con otro periodo. Siempre neutra: subir o bajar compras no es bueno ni malo por sí solo. */
  trend?: FinancialMetricTrend
  loading?: boolean
  /** Visual opcional bajo el importe (minigráfica, composición). */
  children?: React.ReactNode
  className?: string
}

const TREND_ICON: Record<FinancialMetricTrend['direction'], string> = { up: '↑', down: '↓', flat: '→' }

/**
 * Indicador financiero: concepto, importe, explicación y, opcionalmente, un acceso que filtra o navega.
 * La tarjeta no calcula nada: recibe el importe ya formateado.
 * @param props
 * @returns Tarjeta del indicador.
 */
export const FinancialMetricCard: React.FC<FinancialMetricCardProps> = ({
  label,
  value,
  valueTitle,
  valueContent,
  icon,
  description,
  tone = 'neutral',
  emphasis = 'secondary',
  size = 'md',
  info,
  action,
  trend,
  loading = false,
  children,
  className
}) => {
  const id = useId()
  const labelId = `${id}-label`
  const valueId = `${id}-value`
  const iconSize = size === 'lg' ? 20 : emphasis === 'primary' ? 18 : 16
  return (
    <article
      aria-busy={loading || undefined}
      aria-labelledby={labelId}
      className={[styles.card, className].filter(Boolean).join(' ')}
      data-emphasis={emphasis}
      data-interactive={action != null ? 'true' : undefined}
      data-pressed={action?.pressed === true ? 'true' : undefined}
      data-size={size}
      data-tone={tone}
    >
      <header className={styles.header}>
        {icon != null && icon !== '' && (
          <span aria-hidden='true' className={styles.badge}>
            <Icon color='currentColor' icon={icon} size={iconSize} style={{ cursor: 'inherit' }} />
          </span>
        )}
        <h3 className={styles.label} id={labelId}>{label}</h3>
        {info != null && info !== '' && (
          <Tooltip portal position='top' text={info}>
            <button aria-label={`Cómo se calcula: ${label}`} className={styles.info} type='button'>
              <Icon color='currentColor' icon='IconInfo' size={14} style={{ cursor: 'inherit' }} />
            </button>
          </Tooltip>
        )}
      </header>
      {loading
        ? (
          <div className={styles.loading}>
            <Skeleton height={emphasis === 'primary' ? 28 : 20} width='55%' />
            <Skeleton height={12} width='80%' />
          </div>
          )
        : (
          <>
            <p className={styles.value} id={valueId} title={valueTitle ?? value}>{valueContent ?? value}</p>
            {trend != null && (
              <p className={styles.trend} data-direction={trend.direction}>
                <span aria-hidden='true'>{TREND_ICON[trend.direction]}</span>
                {trend.label}
              </p>
            )}
            {Boolean(description) && <p className={styles.description}>{description}</p>}
            {Boolean(children) && <div className={styles.visual}>{children}</div>}
            {action != null && (
              <button
                aria-describedby={`${labelId} ${valueId}`}
                aria-pressed={action.pressed}
                className={styles.action}
                onClick={action.onClick}
                type='button'
              >
                <span>{action.label}</span>
                <span aria-hidden='true' className={styles.arrow}>
                  <Icon color='currentColor' icon='IconArrowRight' size={12} style={{ cursor: 'inherit' }} />
                </span>
              </button>
            )}
          </>
          )}
    </article>
  )
}

export interface FinancialMetricGroupProps {
  title: string
  /** Alcance temporal del grupo («1 dic – 19 dic · cambia con el filtro de fechas»). */
  scope?: React.ReactNode
  /** Ícono del alcance. */
  scopeIcon?: string
  /** `period`: responde a un filtro de fechas. `balance`: saldo a una fecha de corte. */
  kind?: 'period' | 'balance'
  children: React.ReactNode
  className?: string
}

/**
 * Agrupa indicadores que comparten alcance temporal y lo declara en su encabezado,
 * para que movimientos de un periodo y saldos a una fecha no se lean como lo mismo.
 * @param props
 * @returns Sección con encabezado y tarjetas.
 */
export const FinancialMetricGroup: React.FC<FinancialMetricGroupProps> = ({ title, scope, scopeIcon, kind = 'period', children, className }) => {
  const titleId = `${useId()}-title`
  return (
    <section aria-labelledby={titleId} className={[styles.group, className].filter(Boolean).join(' ')} data-kind={kind}>
      <header className={styles.groupHeader}>
        <h2 className={styles.groupTitle} id={titleId}>{title}</h2>
        {Boolean(scope) && (
          <span className={styles.scope}>
            {scopeIcon != null && scopeIcon !== '' && <Icon color='currentColor' icon={scopeIcon} size={12} style={{ cursor: 'inherit' }} />}
            {scope}
          </span>
        )}
      </header>
      <div className={styles.groupBody}>{children}</div>
    </section>
  )
}

/** Columna de indicadores derivados junto a uno principal (p. ej. vencido y próximos bajo «Por pagar»). */
export const FinancialMetricStack: React.FC<{ children: React.ReactNode, ariaLabel?: string }> = ({ children, ariaLabel }) => (
  <div aria-label={ariaLabel} className={styles.stack} role={ariaLabel != null && ariaLabel !== '' ? 'group' : undefined}>{children}</div>
)
