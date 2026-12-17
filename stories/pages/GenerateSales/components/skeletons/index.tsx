'use client'

import React from 'react'

import { Skeleton } from '../../../../molecules/Skeleton'
import { LAYOUT_TYPES } from '../../constants'
import { ProductsSkeleton } from '../ProductsView/ProductsSkeleton'

import styles from './styles.module.css'

/**
 * Marcadores de carga del punto de venta. Cada uno replica la geometría del componente
 * que reemplaza (mismos altos, radios y columnas) para que nada salte al llegar los datos.
 * Solo el contenedor exterior se anuncia a lectores de pantalla; las piezas van aria-hidden.
 */

const RADIUS_TEXT = '4px'
const RADIUS_CONTROL = 'var(--border-radius-sm, 8px)'
const RADIUS_CARD = '10px'

const Bone = ({ width, height, radius = RADIUS_TEXT, margin }: { width: number | string, height: number | string, radius?: string, margin?: string }): React.ReactElement => (
  <Skeleton width={width} height={height} borderRadius={radius} margin={margin} />
)

const Busy = ({ label, className, children }: { label: string, className?: string, children: React.ReactNode }): React.ReactElement => (
  <div className={className} role='status' aria-live='polite' aria-busy='true'>
    <span className={styles.srOnly}>{label}</span>
    {children}
  </div>
)

const repeat = (count: number): number[] => Array.from({ length: Math.max(1, count) }, (_, index) => index)

/* ----------------------------------------------------------------------------- */

export interface CategoriesSkeletonProps {
  /** Pestañas de relleno; el carrusel recorta las que no caben. */
  count?: number
  /** Sin anuncio propio cuando va dentro de otro marcador. */
  silent?: boolean
}

/** Pestañas de categoría (imagen 40×40 + nombre + conteo), como `CategoriesProducts`. */
export const CategoriesSkeleton: React.FC<CategoriesSkeletonProps> = ({ count = 6, silent = false }) => {
  const tiles = repeat(count).map(index => (
    <div key={index} className={styles.categoryTile} aria-hidden='true'>
      <Bone width={40} height={40} radius={RADIUS_CARD} />
      <div className={styles.stack}>
        <Bone width={`${70 - (index % 3) * 12}%`} height={12} />
        <Bone width='45%' height={10} />
      </div>
    </div>
  ))
  if (silent) return <div className={styles.categories} aria-hidden='true'>{tiles}</div>
  return <Busy label='Cargando categorías…' className={styles.categories}>{tiles}</Busy>
}

/** Búsqueda, filtros, limpiar y selector de vista del catálogo: fila de 52px con controles de 40px. */
export const CatalogToolbarSkeleton: React.FC = () => (
  <div className={styles.toolbar} aria-hidden='true'>
    <Bone width='100%' height={40} radius={RADIUS_TEXT} />
    <Bone width={108} height={40} radius='20px' />
    <Bone width={100} height={40} radius='20px' />
    <Bone width={216} height={40} radius='10px' />
  </div>
)

/** Encabezado del carrito (`HeaderInfo`): cliente a la izquierda; total y medio de pago a la derecha. */
export const CartHeaderSkeleton: React.FC = () => (
  <div className={styles.cartHeader} aria-hidden='true'>
    <div className={styles.cartHeaderClient}>
      <Bone width={40} height={40} radius='50%' />
      <div className={styles.stack}>
        <Bone width='55%' height={14} />
      </div>
    </div>
    <Bone width={104} height={56} radius='14px' />
  </div>
)

/** Barra del carrito: título con el conteo y selector de vista (solo iconos). */
export const CartToolsSkeleton: React.FC = () => (
  <div className={styles.cartTools} aria-hidden='true'>
    <Bone width={160} height={14} />
    <Bone width={76} height={40} radius='10px' />
  </div>
)

export interface CartLinesSkeletonProps {
  count?: number
  silent?: boolean
}

/** Líneas del carrito en lista (`CartLineRow`): imagen 48, tres renglones, importe y barra de controles de 38px. */
export const CartLinesSkeleton: React.FC<CartLinesSkeletonProps> = ({ count = 4, silent = false }) => {
  const lines = repeat(count).map(index => (
    <div key={index} className={styles.cartLine} aria-hidden='true'>
      <div className={styles.cartLineMain}>
        <Bone width={48} height={48} radius={RADIUS_CARD} />
        <div className={styles.stack}>
          <Bone width={`${75 - (index % 2) * 20}%`} height={14} />
          <Bone width='40%' height={10} />
        </div>
        <Bone width={64} height={16} />
      </div>
      <div className={styles.cartLineBar}>
        <Bone width={100} height={38} radius={RADIUS_CONTROL} />
        <Bone width={112} height={38} radius='999px' />
        <span className={styles.cartLineTools}><Bone width={126} height={38} radius={RADIUS_CARD} /></span>
      </div>
    </div>
  ))
  if (silent) return <div className={styles.cartLines} aria-hidden='true'>{lines}</div>
  return <Busy label='Cargando el carrito…' className={styles.cartLines}>{lines}</Busy>
}

/** Pie del carrito: contador, total y botón de cobrar. */
export const CartFooterSkeleton: React.FC = () => (
  <div className={styles.cartFooter} aria-hidden='true'>
    <div className={styles.cartFooterSummary}>
      <Bone width={64} height={28} radius='999px' />
      <Bone width={140} height={26} />
    </div>
    <Bone width='100%' height={48} radius={RADIUS_CONTROL} />
  </div>
)

export interface PaymentMethodsSkeletonProps {
  count?: number
}

/** Medios de pago del panel de cobro (icono + nombre por tarjeta). */
export const PaymentMethodsSkeleton: React.FC<PaymentMethodsSkeletonProps> = ({ count = 4 }) => (
  <Busy label='Cargando medios de pago…' className={styles.paymentMethods}>
    {repeat(count).map(index => (
      <div key={index} className={styles.paymentMethod} aria-hidden='true'>
        <Bone width={28} height={28} radius='50%' />
        <Bone width='60%' height={10} />
      </div>
    ))}
  </Busy>
)

export interface InlineValueSkeletonProps {
  width?: number | string
  height?: number
  label?: string
}

/** Un valor de texto que aún no llega (nombre del cliente, medio de pago). */
export const InlineValueSkeleton: React.FC<InlineValueSkeletonProps> = ({ width = 96, height = 12, label = 'Cargando…' }) => (
  <span className={styles.inline} role='status' aria-busy='true'>
    <span className={styles.srOnly}>{label}</span>
    <span aria-hidden='true'><Bone width={width} height={height} /></span>
  </span>
)

export interface SalesShellSkeletonProps {
  /** 'modal': pantalla completa sobre la app; 'embedded': llena el hueco de la página. */
  variant?: 'modal' | 'embedded'
}

/**
 * Punto de venta completo mientras se descarga y monta: categorías, barra de búsqueda,
 * catálogo, encabezado, líneas y pie del carrito, con la misma distribución 2/3 · 1/3.
 */
export const SalesShellSkeleton: React.FC<SalesShellSkeletonProps> = ({ variant = 'modal' }) => (
  <Busy
    label='Abriendo el punto de venta…'
    className={`${styles.shell} ${variant === 'modal' ? styles.shellModal : ''}`}
  >
    {variant === 'modal' && (
      <div className={styles.shellTopBar} aria-hidden='true'>
        <Bone width={160} height={18} />
        <Bone width={32} height={32} radius='50%' />
      </div>
    )}
    <div className={styles.shellBody} aria-hidden='true'>
      <section className={styles.shellCatalog}>
        <div className={styles.rowIdentity}><CategoriesSkeleton silent /></div>
        <CatalogToolbarSkeleton />
        <div className={styles.rowHandle} />
        <div className={styles.shellProducts}>
          <ProductsSkeleton layout={LAYOUT_TYPES.COLUMN} count={12} />
        </div>
      </section>
      <section className={styles.shellCart}>
        <CartHeaderSkeleton />
        <CartToolsSkeleton />
        <div className={styles.rowHandle} />
        <div className={styles.shellCartLines}>
          <CartLinesSkeleton silent count={3} />
        </div>
        <CartFooterSkeleton />
      </section>
    </div>
  </Busy>
)
