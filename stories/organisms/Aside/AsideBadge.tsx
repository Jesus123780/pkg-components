'use client'

import React, { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import styles from './AsideBadge.module.css'

export type AsideBadgeTone = 'brand' | 'neutral' | 'success' | 'warning'

/**
 * Contador o aviso de una entrada del menú. Un badge sin `count` positivo y sin
 * `dot` no se pinta, así el consumidor puede enviar siempre el objeto.
 */
export interface AsideBadge {
  /** Cantidad a mostrar; 0, negativos o no finitos no pintan nada (salvo `dot`). */
  count?: number
  /** Aviso sin número (p. ej. configuración pendiente). */
  dot?: boolean
  /** `brand` exige atención; `neutral`/`success` informan; `warning` alerta sin urgencia. */
  tone?: AsideBadgeTone
  /** Texto accesible: «{count} {label}» (p. ej. «3 pedidos nuevos»). Con `dot`, el texto completo. */
  label?: string
  /** Tope visible; por encima se muestra «{max}+». Por defecto 99. */
  max?: number
  /** Resalta con una animación breve cada aumento del contador. Por defecto true. */
  bumpOnIncrease?: boolean
}

/**
 * Badges indexados por la ruta del menú sin barra inicial, tal como llega en
 * `mPath`/`smPath` (`orders`, `finance/cancellations`, `management?tab=roles`).
 */
export type AsideBadges = Readonly<Record<string, AsideBadge | null | undefined>>

const DEFAULT_MAX = 99

const safeCount = (count?: number): number =>
  typeof count === 'number' && Number.isFinite(count) && count > 0 ? Math.floor(count) : 0

export const isBadgeVisible = (badge?: AsideBadge | null): badge is AsideBadge =>
  badge != null && (badge.dot === true || safeCount(badge.count) > 0)

export const formatBadgeCount = (count: number, max = DEFAULT_MAX): string => {
  const limit = Number.isFinite(max) ? Math.max(1, Math.floor(max)) : DEFAULT_MAX
  return count > limit ? `${limit}+` : String(count)
}

/** Ruta de menú o href → clave de `AsideBadges` (sin barras iniciales ni finales). */
export const badgeKey = (path?: string | null): string =>
  String(path ?? '').trim().replace(/^\/+/, '').replace(/\/+(?=\?|$)/, '')

export const resolveBadge = (badges: AsideBadges | undefined, path?: string | null): AsideBadge | undefined => {
  if (badges == null) return undefined
  const badge = badges[badgeKey(path)]
  return isBadgeVisible(badge) ? badge : undefined
}

/** Texto accesible del badge, para concatenar al nombre de la entrada. */
export const badgeDescription = (badge?: AsideBadge | null): string => {
  if (!isBadgeVisible(badge)) return ''
  const count = safeCount(badge.count)
  // `||`: un label vacío también usa el texto por defecto.
  if (count === 0) return badge.label || 'Requiere atención'
  return `${count} ${badge.label || (count === 1 ? 'novedad' : 'novedades')}`
}

/**
 * Agrega badges (cabecera cerrada de un grupo, botón «Expandir menú»). Solo
 * participan los que piden atención (`brand`/`warning`; `neutral`/`success` son
 * informativos y no se mezclan). Una sola fuente conserva su badge tal cual.
 * Varias: si todos los contadores comparten etiqueta se suman; si no (o solo
 * hay avisos), un punto «Requiere atención». El tono es el más urgente.
 */
export const aggregateBadges = (items: Array<AsideBadge | undefined>, label = 'novedades'): AsideBadge | undefined => {
  const visible = items.filter(isBadgeVisible).filter(badge => {
    const tone = badge.tone ?? 'brand'
    return tone === 'brand' || tone === 'warning'
  })
  if (visible.length === 0) return undefined
  // Una sola fuente conserva su propio texto («3 pedidos nuevos»).
  if (visible.length === 1) return visible[0]
  const tone: AsideBadgeTone = visible.some(badge => (badge.tone ?? 'brand') === 'brand') ? 'brand' : 'warning'
  const counted = visible.filter(badge => safeCount(badge.count) > 0)
  const labels = counted.map(badge => badge.label || '')
  if (counted.length === 0 || labels.some(text => text !== labels[0])) return { dot: true, tone, label: 'Requiere atención' }
  const count = counted.reduce((total, badge) => total + safeCount(badge.count), 0)
  // Sin etiqueta propia: «1 novedad» / «N novedades».
  const text = labels[0] !== '' ? labels[0] : (count === 1 && label === 'novedades' ? 'novedad' : label)
  return { count, tone, label: text }
}

interface AsideBadgeViewProps {
  badge: AsideBadge
  /** `inline`: al final de la fila; `corner`: sobre el icono (menú colapsado / rail). */
  placement?: 'inline' | 'corner'
  className?: string
}

/** Visual del badge. Es decorativo: el texto accesible va en el control que lo contiene. */
export const AsideBadgeView: React.FC<AsideBadgeViewProps> = ({ badge, placement = 'inline', className }) => {
  const count = safeCount(badge.count)
  const previous = useRef(count)
  const [bump, setBump] = useState(false)

  useEffect(() => {
    const increased = count > previous.current
    previous.current = count
    // Sin aumento se apaga: si bajó antes de 700 ms, el cleanup canceló el timer que lo hacía.
    if (!increased || badge.bumpOnIncrease === false) { setBump(false); return }
    setBump(true)
    const timer = window.setTimeout(() => setBump(false), 700)
    return () => window.clearTimeout(timer)
  }, [count, badge.bumpOnIncrease])

  if (!isBadgeVisible(badge)) return null
  const asDot = count === 0
  return (
    <span
      aria-hidden='true'
      data-tone={badge.tone ?? 'brand'}
      data-placement={placement}
      className={clsx(styles.badge, asDot && styles.dot, bump && styles.bump, className)}
    >
      {asDot ? null : formatBadgeCount(count, badge.max)}
    </span>
  )
}
