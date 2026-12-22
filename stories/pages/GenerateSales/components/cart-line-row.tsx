'use client'

import React, { useMemo } from 'react'

import { getGlobalStyle } from '../../../../helpers'
import { getNumberCurrency } from '../../../../utils/numberLocale'
import { Icon } from '../../../atoms'
import { QuantityButtonFloat } from '../../../molecules/QuantityButtonFloat'
import { normalizeImageName } from '../../../organisms/MiniCardProduct/normalizeImageName'
import { OrderProductDetail } from '../../../organisms/OrderProductDetail'
import type { OrderProductChoiceGroup, OrderProductExtra, OrderProductLine } from '../../../organisms/OrderProductDetail'

import styles from './cart-line-row.module.css'

/** Línea del carrito tal como la guarda useSales (solo los campos que se pintan). */
export interface CartLine {
  pId: string
  pName?: string
  ProImage?: string | null
  ProDescription?: string | null
  ProQuantity?: number
  /** Total de la línea (cantidad × unidad, ya con descuento; 0 si es gratis). */
  ProPrice?: number
  unitPrice?: number
  originalProPrice?: number
  /** Descuento de catálogo: useSales no lo aplica al precio, así que la lista no lo pinta (igual que la tarjeta). */
  ProDescuento?: number
  free?: boolean
  editing?: boolean
  comment?: string
  /** Origen elegido para esta línea («Lote de Andina»); sin él, salen las unidades más antiguas. */
  stockOriginLabel?: string | null
  dataExtra?: Array<{ exPid?: string, extraName?: string, quantity?: number, extraPrice?: number, newExtraPrice?: number, originalNewExtraPrice?: number }>
  dataOptional?: Array<{ opExPid?: string, OptionalProName?: string, name?: string, ExtProductFoodsSubOptionalAll?: Array<{ opSubExPid?: string, OptionalSubProName?: string, name?: string, check?: boolean }> }>
}

export interface CartLineRowProps {
  product: CartLine
  /** Imagen vigente del catálogo (la línea guarda una copia). */
  image?: string | null
  onIncrement: () => void
  onDecrement: () => void
  onToggleEditing: () => void
  onChangeQuantity: (event: { target: { name: string, value: number } }) => void
  onCancelQuantity: () => void
  onConfirmQuantity: () => void
  onToggleFree: () => void
  onComment: () => void
  onSubItems: () => void
  /** Elegir de qué origen salen las unidades; sin él no se ofrece. */
  onOrigin?: () => void
  onDelete: () => void
}

const money = (value: number | null | undefined): string | null =>
  typeof value === 'number' && Number.isFinite(value) ? String(value) : null

/**
 * Traduce la línea del carrito a la forma de `OrderProductDetail`: el POS pinta la línea igual
 * que el detalle de la venta (/orders/:id), con los mismos importes, opciones y complementos.
 */
export const toOrderProductLine = (product: CartLine, image?: string | null): OrderProductLine => {
  const quantity = Number(product.ProQuantity ?? 0)
  const unit = typeof product.unitPrice === 'number'
    ? product.unitPrice
    : quantity > 0 ? Number(product.ProPrice ?? 0) / quantity : Number(product.ProPrice ?? 0)
  const free = product.free === true
  const total = free ? 0 : Number(product.ProPrice ?? 0)
  // Sin precio original guardado, el original es el propio total de la línea (evita un tachado falso por
  // flotantes de unit × cantidad); si es gratis, el original se reconstruye redondeado a centavos.
  const original = typeof product.originalProPrice === 'number'
    ? product.originalProPrice
    : free ? Math.round(unit * quantity * 100) / 100 : Number(product.ProPrice ?? 0)

  const extras: OrderProductExtra[] = (product.dataExtra ?? [])
    .filter(extra => Number(extra?.quantity ?? 0) > 0)
    .map((extra, index) => ({
      id: String(extra.exPid ?? `extra-${index}`),
      label: extra.extraName ?? 'Complemento',
      quantity: Number(extra.quantity),
      unitPrice: money(extra.extraPrice),
      gross: money(extra.originalNewExtraPrice ?? extra.newExtraPrice),
      net: money(extra.newExtraPrice)
    }))

  const choiceGroups: OrderProductChoiceGroup[] = (product.dataOptional ?? [])
    .map((group, index) => ({
      id: String(group.opExPid ?? `optional-${index}`),
      label: group.OptionalProName ?? group.name ?? 'Opciones',
      choices: (group.ExtProductFoodsSubOptionalAll ?? [])
        .filter(choice => choice?.check !== false && Boolean(choice?.OptionalSubProName ?? choice?.name))
        .map((choice, choiceIndex) => ({ id: String(choice.opSubExPid ?? `${index}-${choiceIndex}`), label: String(choice.OptionalSubProName ?? choice.name) }))
    }))
    .filter(group => group.choices.length > 0)

  return {
    id: String(product.pId),
    name: product.pName ?? '',
    image: `/api/images/${normalizeImageName(image ?? product.ProImage ?? '')}`,
    productId: String(product.pId),
    description: product.ProDescription ?? null,
    quantity,
    unitPrice: money(unit),
    originalUnitPrice: money(unit),
    productTotal: money(total),
    productOriginalTotal: money(original),
    verified: true,
    courtesy: free,
    note: product.comment ?? null,
    choiceGroups,
    extras,
    adjustments: []
  }
}

/** Nombre accesible del botón de origen, con la elección vigente. */
export const originActionLabel = (name: string, chosen?: string | null): string =>
  `Elegir de dónde salen las unidades de ${name}${chosen !== undefined && chosen !== null && chosen !== '' ? `. Ahora: ${chosen}` : ''}`

/** Aviso de una línea gratis que lleva complementos: estos sí se cobran. */
export const FREE_WITH_EXTRAS_NOTICE = 'El producto va gratis; los complementos se cobran.'

/**
 * Vista de lista del carrito: una línea debajo de otra con lo que muestra la tarjeta del carrito
 * (imagen, nombre, descripción, precio —tachado si la línea tiene precio original—, gratis,
 * cantidad editable, comentario, complementos y opcionales), sobre el mismo componente que el
 * detalle de la venta. Como la tarjeta del carrito, no muestra el descuento de catálogo.
 *
 * Los controles forman una barra (`actionsLayout='bar'`): bajo la línea cuando el carrito es
 * angosto y en la misma fila, entre el nombre y el importe, cuando hay ancho (≥ 680px).
 */
export const CartLineRow: React.FC<CartLineRowProps> = ({
  product, image,
  onIncrement, onDecrement, onToggleEditing, onChangeQuantity, onCancelQuantity, onConfirmQuantity,
  onToggleFree, onComment, onSubItems, onOrigin, onDelete
}) => {
  const line = useMemo(() => toOrderProductLine(product, image), [product, image])
  const name = product.pName ?? 'producto'
  const free = product.free === true
  const hasComment = (product.comment ?? '').trim() !== ''

  const hasOrigin = product.stockOriginLabel !== undefined && product.stockOriginLabel !== null && product.stockOriginLabel !== ''
  return (
    <div className={styles.row}>
      <OrderProductDetail
        product={line}
        currency={getNumberCurrency()}
        variant='compact'
        showDescription
        actionsLayout='bar'
        // El control «Gratis» ya queda pulsado y el importe pasa a 0 con el original tachado.
        courtesyLabel={null}
        courtesyNotice={line.extras.length > 0 ? FREE_WITH_EXTRAS_NOTICE : null}
        actions={(
          <div className={styles.bar}>
            <div className={styles.quantity}>
              <QuantityButtonFloat
                label={`cantidad de ${name}`}
                handleDecrement={onDecrement}
                handleIncrement={onIncrement}
                handleToggleEditingStatus={onToggleEditing}
                handleSuccessUpdateQuantity={onConfirmQuantity}
                handleCancelUpdateQuantity={onCancelQuantity}
                handleChangeQuantity={onChangeQuantity}
                keepWhileEmpty
                open
                editable
                editing={product.editing === true}
                quantity={product.ProQuantity ?? 0}
              />
            </div>

            <button
              type='button'
              className={styles.free}
              data-active={free || undefined}
              aria-pressed={free}
              onClick={onToggleFree}
            >
              {free && <Icon icon='IconSuccess' size={14} color='currentColor' style={{ cursor: 'inherit' }} />}
              {free ? 'Gratis' : 'Marcar gratis'}
            </button>

            <span className={styles.tools}>
              {onOrigin !== undefined && (
                <button
                  type='button'
                  className={styles.icon}
                  data-active={Boolean(product.stockOriginLabel) || undefined}
                  onClick={onOrigin}
                  aria-label={originActionLabel(name, product.stockOriginLabel)}
                  title={hasOrigin ? `Salen de: ${product.stockOriginLabel}` : 'Elegir de dónde salen'}
                >
                  <Icon icon='IconInventory' size={18} color={getGlobalStyle('--color-icons-primary')} style={{ cursor: 'inherit' }} />
                </button>
              )}
              <button type='button' className={styles.icon} onClick={onSubItems} aria-label={`Extras y opcionales de ${name}`} title='Extras y opcionales'>
                <Icon icon='IconBox' size={18} color={getGlobalStyle('--color-icons-primary')} style={{ cursor: 'inherit' }} />
              </button>
              <button
                type='button'
                className={styles.icon}
                data-tone='comment'
                onClick={onComment}
                aria-label={hasComment ? `Editar comentario de ${name}` : `Agregar comentario a ${name}`}
                title={hasComment ? 'Editar comentario' : 'Agregar comentario'}
              >
                <Icon icon={hasComment ? 'IconEditComment' : 'IconAddComment'} size={18} color={getGlobalStyle('--color-icons-white')} style={{ cursor: 'inherit' }} />
              </button>
              <button type='button' className={styles.icon} data-tone='delete' onClick={onDelete} aria-label={`Eliminar ${name}`} title='Eliminar producto'>
                <Icon icon='IconDelete' size={18} style={{ cursor: 'inherit' }} />
              </button>
            </span>
          </div>
        )}
      />
      {hasOrigin && <p className={styles.origin}>Salen de: {product.stockOriginLabel}</p>}
    </div>
  )
}
