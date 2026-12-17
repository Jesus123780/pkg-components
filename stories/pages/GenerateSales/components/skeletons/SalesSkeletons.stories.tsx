import React from 'react'

import {
  CartFooterSkeleton, CartHeaderSkeleton, CartLinesSkeleton, CartToolsSkeleton, CatalogToolbarSkeleton,
  CategoriesSkeleton, InlineValueSkeleton, PaymentMethodsSkeleton, SalesShellSkeleton
} from './index'

export default {
  title: 'pages/GenerateSales/Skeletons',
  component: SalesShellSkeleton
}

const frame: React.CSSProperties = { width: 1280, height: 760, border: '1px solid #eee' }

/** POS completo mientras abre (variante embebida para verlo dentro del lienzo). */
export const PuntoDeVenta = (): React.ReactElement => (
  <div style={frame}><SalesShellSkeleton variant='embedded' /></div>
)

/** Cada pieza por separado, como aparece en su componente. */
export const PorComponente = (): React.ReactElement => (
  <div style={{ display: 'grid', gap: 32, maxWidth: 900, padding: 16 }}>
    <section><h4>Categorías</h4><CategoriesSkeleton /></section>
    <section><h4>Búsqueda y filtros</h4><CatalogToolbarSkeleton /></section>
    <section style={{ maxWidth: 420 }}><h4>Encabezado del carrito</h4><CartHeaderSkeleton /></section>
    <section style={{ maxWidth: 420 }}><h4>Barra del carrito</h4><CartToolsSkeleton /></section>
    <section style={{ maxWidth: 420 }}><h4>Líneas del carrito</h4><CartLinesSkeleton /></section>
    <section style={{ maxWidth: 420 }}><h4>Pie del carrito</h4><CartFooterSkeleton /></section>
    <section style={{ maxWidth: 420 }}><h4>Medios de pago</h4><PaymentMethodsSkeleton /></section>
    <section><h4>Valor en línea</h4>Cliente: <InlineValueSkeleton width={120} /></section>
  </div>
)
