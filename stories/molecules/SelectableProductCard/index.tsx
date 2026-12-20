'use client'

import React, { memo, useState } from 'react'

import { HighlightMatch } from '../../atoms/HighlightMatch'
import { Icon } from '../../atoms/Icon'
import { StatusTag, type StatusTone } from '../../atoms/StatusTag'
import styles from './styles.module.css'

export interface ProductThumbnailProps {
  /** URL ya resuelta de la imagen. Vacía o con error: muestra el icono de producto. */
  src?: string | null
  /** Tamaño en px del cuadro. */
  size?: number
  className?: string
}

/** Miniatura de producto con carga diferida y respaldo sin imagen. Decorativa: el nombre va en texto. */
export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({ src, size = 56, className }) => {
  const [failed, setFailed] = useState<string | null>(null)
  const usable = src != null && src !== '' && failed !== src
  const thumbStyle: React.CSSProperties & { '--thumb-size': string } = { '--thumb-size': `${size}px` }
  return (
    <span
      aria-hidden='true'
      className={[styles.thumbnail, className].filter(Boolean).join(' ')}
      style={thumbStyle}
    >
      {usable
        ? <img alt='' decoding='async' height={size} loading='lazy' onError={() => { setFailed(src) }} src={src} width={size} />
        : <Icon color='currentColor' icon='IconBox' size={Math.round(size * 0.42)} />}
    </span>
  )
}

export interface SelectableProductDetail {
  /** Nombre de un icono de pkg-components (IconCategorie, IconBarcode…). */
  icon?: string
  label: string
}

export interface SelectableProductCardProps {
  name: string
  imageSrc?: string | null
  /** Datos de reconocimiento (categoría, SKU, código). Se muestran en una línea. */
  details?: readonly SelectableProductDetail[]
  selected: boolean
  /** No seleccionable (sigue enfocable con aria-disabled). Usa `status` para explicar por qué. */
  disabled?: boolean
  /** Estado visible, p. ej. «Ya agregado». */
  status?: { label: string, tone?: StatusTone }
  /** Texto a resaltar en el nombre (búsqueda actual). */
  highlight?: string | null
  onToggle?: () => void
  className?: string
}

/**
 * Tarjeta de producto para selección múltiple.
 * Toda la superficie es un checkbox (role='checkbox'), con check visible además del color.
 * Sin precio ni cantidades: sirve para elegir, no para vender.
 */
const SelectableProductCardComponent: React.FC<SelectableProductCardProps> = ({
  name,
  imageSrc,
  details = [],
  selected,
  disabled = false,
  status,
  highlight,
  onToggle,
  className
}) => {
  const visibleDetails = details.filter(detail => detail.label !== '')
  return (
    <button
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      className={[styles.card, selected ? styles.selected : '', disabled ? styles.disabled : '', className].filter(Boolean).join(' ')}
      onClick={disabled ? undefined : onToggle}
      role='checkbox'
      title={name}
      type='button'
    >
      <ProductThumbnail src={imageSrc} />
      <span className={styles.body}>
        <span className={styles.name}><HighlightMatch query={highlight} text={name} /></span>
        {visibleDetails.length > 0 && (
          <span className={styles.details}>
            {visibleDetails.map(detail => (
              <span className={styles.detail} key={`${detail.icon ?? ''}:${detail.label}`}>
                {detail.icon != null && <Icon color='currentColor' icon={detail.icon} size={14} />}
                <span className={styles.detailLabel}>{detail.label}</span>
              </span>
            ))}
          </span>
        )}
        {status != null && <span className={styles.status}><StatusTag label={status.label} size='sm' tone={status.tone ?? 'success'} /></span>}
      </span>
      {!disabled && (
        <span aria-hidden='true' className={styles.check}>
          <Icon color='currentColor' icon='IconMiniCheck' size={11} />
        </span>
      )}
    </button>
  )
}

/** Memorizado: al marcar un producto solo se vuelve a pintar esa tarjeta (pasar `onToggle` estable). */
export const SelectableProductCard = memo(SelectableProductCardComponent)
