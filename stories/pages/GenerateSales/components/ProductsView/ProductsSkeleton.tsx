'use client'

import React from 'react'

import { Skeleton } from '../../../../molecules/Skeleton'
import { LAYOUT_TYPES } from '../../constants'

import styles from './styles.module.css'

export interface ProductsSkeletonProps {
  layout: LAYOUT_TYPES
  /** Tarjetas (o filas) de relleno; por defecto llena una pantalla típica del POS. */
  count?: number
}

/**
 * Marcador de carga del catálogo de la venta: replica la geometría de `MiniCardProduct`
 * (imagen, nombre, precio y botón) en la cuadrícula, o filas en la vista de tabla, para que
 * la pantalla no salte al llegar los productos. Se anuncia una sola vez a lectores de pantalla.
 */
export const ProductsSkeleton: React.FC<ProductsSkeletonProps> = ({ layout, count = 18 }) => {
  const items = Array.from({ length: Math.max(1, count) })

  if (layout !== LAYOUT_TYPES.COLUMN) {
    return (
      <div className={styles['skeleton-table']} role='status' aria-live='polite' aria-busy='true'>
        <span className={styles['skeleton-sr-only']}>Cargando productos…</span>
        {items.map((_, index) => (
          <div key={index} className={styles['skeleton-row']} aria-hidden='true'>
            <Skeleton height={48} width={48} borderRadius='var(--border-radius-xs, 4px)' />
            <Skeleton height={14} width='40%' borderRadius='4px' />
            <Skeleton height={14} width='15%' borderRadius='4px' />
            <Skeleton height={14} width='10%' borderRadius='4px' />
            <Skeleton height={38} width='100%' borderRadius='10px' />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className={styles['skeleton-grid']} role='status' aria-live='polite' aria-busy='true'>
      <span className={styles['skeleton-sr-only']}>Cargando productos…</span>
      {items.map((_, index) => (
        <div key={index} className={styles['skeleton-card']} aria-hidden='true'>
          <Skeleton height={110} width='100%' borderRadius='var(--border-radius-xs, 4px)' />
          <Skeleton height={12} width='90%' borderRadius='4px' />
          <Skeleton height={12} width='60%' borderRadius='4px' />
          <Skeleton height={16} width='45%' borderRadius='4px' />
          <Skeleton height={30} width='100%' margin='auto 0 0' borderRadius='var(--border-radius-sm, 8px)' />
        </div>
      ))}
    </div>
  )
}
