import React, { useState } from 'react'

import { getGlobalStyle } from '../../../helpers'
import { quantityWithUnit } from '../../../utils/measureUnit'
import { Icon, Image } from '../../atoms'
import { QuantityButton } from '../../molecules'
import { normalizeImageName } from '../MiniCardProduct'
import { optionalsText } from '../TableSessionPanel'
import { amount, lineBase, lineExtras, lineTotal, money, unitOf } from './helpers'
import styles from './pending-orders.module.css'
import type { PendingOrderProduct } from './types'

const MAX_QUANTITY = 999
/** Detalles visibles antes de plegar (complementos + opcionales). */
const VISIBLE_DETAILS = 3

interface OrderLineProps {
  product: PendingOrderProduct
  disabled: boolean
  canRemove: boolean
  /** Tope por stock vendible; null si el producto no controla stock. */
  max?: number | null
  onQuantity: (quantity: number) => void
  onRemove: () => void
}

/**
 * Un producto de la orden: base, complementos (con precio), opcionales y nota,
 * con cantidad editable (táctil) y total de la línea.
 * @param props Producto y acciones.
 * @returns Fila del detalle.
 */
export const OrderLine: React.FC<OrderLineProps> = ({ product, disabled, canRemove, max = null, onQuantity, onRemove }) => {
  const [expanded, setExpanded] = useState(false)
  const quantity = Math.max(1, amount(product.ProQuantity))
  const extras = lineExtras(product)
  const optionals = optionalsText(product.dataOptional)
  const comment = String(product.comment ?? '').trim()
  const detailCount = extras.length + optionals.length
  const collapsible = detailCount > VISIBLE_DETAILS
  const visibleExtras = collapsible && !expanded ? extras.slice(0, VISIBLE_DETAILS) : extras
  const visibleOptionals = collapsible && !expanded ? optionals.slice(0, Math.max(0, VISIBLE_DETAILS - visibleExtras.length)) : optionals
  const name = product.pName ?? 'Producto'
  const limit = max === null ? MAX_QUANTITY : Math.min(MAX_QUANTITY, max)
  // Otra venta pudo consumir el stock después de armar la orden.
  const exceeded = max !== null && quantity > max

  return (
    <li className={styles.line}>
      <Image
        className={styles.thumb}
        src={`/api/images/${normalizeImageName(product.ProImage)}`}
        alt=''
        width='48'
        height='48'
      />

      <div className={styles.lineBody}>
        <span className={styles.lineName} title={name}>{name}</span>
        <span className={styles.lineBase}>
          {product.free === true ? 'Cortesía' : `${quantityWithUnit(quantity, product.measureUnit)} × ${money(unitOf(product))}`}
          {extras.length > 0 && <span className={styles.muted}> · base {money(lineBase(product))}</span>}
        </span>

        {(visibleExtras.length > 0 || visibleOptionals.length > 0) && (
          <ul className={styles.details}>
            {visibleExtras.map(extra => (
              <li key={extra.key} className={styles.detailRow}>
                <span>+{extra.quantity} {extra.name}</span>
                <span className={styles.detailPrice}>{money(extra.total)}</span>
              </li>
            ))}
            {visibleOptionals.map(text => (
              <li key={text} className={styles.detailRow}>
                <span className={styles.optional}>{text}</span>
              </li>
            ))}
          </ul>
        )}
        {collapsible && (
          <button type='button' className={styles.linkButton} aria-expanded={expanded} onClick={() => { setExpanded(value => !value) }}>
            {expanded ? 'Ver menos' : `Ver ${detailCount - VISIBLE_DETAILS} más`}
          </button>
        )}
        {comment !== '' && <span className={styles.lineComment}>“{comment}”</span>}
      </div>

      <div className={styles.lineSide}>
        <QuantityButton
          width='140px'
          padding='0'
          editable
          min={1}
          max={Math.max(1, limit)}
          quantity={quantity}
          disabled={disabled}
          validationOne={quantity <= 1}
          inputAriaLabel={`Cantidad de ${name}`}
          handleDecrement={() => { if (quantity > 1) onQuantity(quantity - 1) }}
          handleIncrement={() => { if (quantity < limit) onQuantity(quantity + 1) }}
          onChangeQuantity={onQuantity}
        />
        <span className={styles.lineTotal}>{money(lineTotal(product))}</span>
        {max !== null && (exceeded || quantity >= max) && (
          <span className={styles.stockHint} data-exceeded={exceeded} role={exceeded ? 'alert' : undefined}>
            {max === 0 ? 'Sin stock disponible' : exceeded ? `Solo quedan ${max}` : `Máx. ${max}`}
          </span>
        )}
      </div>

      {canRemove
        ? (
          <button
            type='button'
            className={styles.removeLine}
            aria-label={`Quitar ${name} de la orden`}
            title='Quitar de la orden'
            disabled={disabled}
            onClick={onRemove}
          >
            <Icon icon='IconCancel' size={16} color={getGlobalStyle('--color-icons-gray')} />
          </button>
          )
        : <span aria-hidden='true' />}
    </li>
  )
}
