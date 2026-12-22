'use client'

import React from 'react'

import { getGlobalStyle } from '../../../helpers'
import { Icon } from '../../atoms'
import styles from './styles.module.css'

export interface CursorPaginationProps {
  /** Texto de posición, p. ej. «1–6 de 1.204». Se anuncia en vivo al cambiar. */
  label?: string
  hasPrevious: boolean
  hasNext: boolean
  onPrevious: () => void
  onNext: () => void
  /** Deshabilita ambos botones mientras llega la página pedida. */
  loading?: boolean
  /** Nombre accesible de la navegación. */
  ariaLabel?: string
  previousLabel?: string
  nextLabel?: string
  className?: string
}

/**
 * Anterior / Siguiente para listas paginadas por cursor (sin total de páginas ni salto a página N).
 * Para paginación numerada usar Pagination.
 */
export const CursorPagination: React.FC<CursorPaginationProps> = ({
  label,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  loading = false,
  ariaLabel = 'Paginación',
  previousLabel = 'Página anterior',
  nextLabel = 'Página siguiente',
  className
}) => {
  if (!hasPrevious && !hasNext) return null
  const color = getGlobalStyle('--color-icons-gray')

  return (
    <nav aria-label={ariaLabel} className={[styles.pager, className].filter(Boolean).join(' ')}>
      {label != null && label !== '' && (
        <span aria-live='polite' className={styles.label}>{label}</span>
      )}
      <div className={styles.buttons}>
        <button
          aria-label={previousLabel}
          className={styles.button}
          disabled={!hasPrevious || loading}
          onClick={onPrevious}
          title={previousLabel}
          type='button'
        >
          <Icon color={color} icon='IconArrowLeft' size={16} />
        </button>
        <button
          aria-label={nextLabel}
          className={styles.button}
          disabled={!hasNext || loading}
          onClick={onNext}
          title={nextLabel}
          type='button'
        >
          <span className={styles.mirrored}>
            <Icon color={color} icon='IconArrowLeft' size={16} />
          </span>
        </button>
      </div>
    </nav>
  )
}
