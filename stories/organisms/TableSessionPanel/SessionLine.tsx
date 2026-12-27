'use client'

import React, { useState } from 'react'

import { numberFormat } from '../../../utils'
import { quantityWithUnit } from '../../../utils/measureUnit'
import { Barcode } from '../../atoms/Barcode'
import { CopyToClipboard } from '../../atoms/CopyToClipboard'
import { Icon } from '../../atoms/Icon'
import { normalizeImageName } from '../MiniCardProduct/normalizeImageName'
import { isInactive, lineFinance, lineTaxNote, type LineTaxView, type SessionProductView } from './finance'
import styles from './line.module.css'

export interface SessionLineItem {
  itemId: string
  pId?: string
  productName: string
  quantity: number
  unitPrice: string
  lineTotal: string
  extras: Array<{ exPid: string, name: string, quantity: number, unitPrice?: string | null }>
  optionals?: unknown
  comment?: string | null
  status: 'ACTIVE' | 'VOID'
  voidReason?: string | null
  product?: SessionProductView | null
  productCategory?: string | null
}

interface SessionLineProps {
  item: SessionLineItem
  /** Selected optionals already as text ("Group: a, b"). */
  optionals: string[]
  /** Link to the product in the catalog. */
  productHref?: (pId: string) => string
  /** Void button (supervisor); omitted when the line cannot be voided. */
  onVoid?: () => void
  busy?: boolean
  /** Inline confirmation (void reason) rendered under the line. */
  children?: React.ReactNode
  /** The tab has catalog data at all (SessionFinance.catalogAvailable); without it a null product is not flagged. */
  catalogAvailable?: boolean
  /** Tax resolved by the engine for this line; omitted = no tax info shown. */
  tax?: LineTaxView | null
}

const money = (value: number | string): string => String(numberFormat(Number(value)))
const FALLBACK = '/images/placeholder-image.webp'

/** Image URL served by the app's image endpoint (same rule as the product cards). */
const imageOf = (image?: string | null): string => {
  const value = String(image ?? '').trim()
  if (value.startsWith('http')) { return value }

  return `/api/images/${normalizeImageName(value)}`
}

/**
 * One consumption line of a table tab, shaped like a product-list row: photo, name with
 * tags and category, description, barcode/SKU with copy, extras with their price, options,
 * the customer's note and the money context the cashier needs (discount, tax, catalog drift).
 */
export const SessionLine: React.FC<SessionLineProps> = ({ item, optionals, productHref, onVoid, busy = false, children, catalogAvailable = true, tax }) => {
  const [expanded, setExpanded] = useState(false)
  const product = item.product ?? null
  const finance = lineFinance(item)
  const voided = item.status === 'VOID'
  const inactive = isInactive(product)
  // null = no catalog data (deleted, failed query or no permission); undefined = old API, says nothing.
  const missing = catalogAvailable && item.product === null
  const barcode = (product?.ProBarCode ?? '').trim()
  const sku = (product?.pCode ?? '').trim()
  const description = (product?.ProDescription ?? '').trim()
  const tag = (product?.getOneTags?.nameTag ?? '').trim()
  const featured = Number(product?.ProOutstanding) > 0
  const productId = String(item.pId ?? product?.pId ?? '')
  const href = productHref !== undefined && productId !== '' ? productHref(productId) : null
  const priceNotes = [
    finance.discountPercent !== null && finance.before !== null ? `-${finance.discountPercent}% (antes ${money(finance.before)})` : null,
    voided ? null : lineTaxNote(tax)
  ].filter((note): note is string => note !== null)

  return (
    <li className={`${styles.line} ${voided ? styles.voided : ''}`} data-testid='session-line'>
      <div className={styles.media}>
        <img
          alt=''
          className={styles.thumb}
          height={48}
          loading='lazy'
          src={imageOf(product?.ProImage)}
          width={48}
          onError={event => { if (!event.currentTarget.src.endsWith(FALLBACK)) { event.currentTarget.src = FALLBACK } }}
        />
        <span className={styles.qty} aria-label={`${item.quantity} unidades`}>{item.quantity}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.nameRow}>
          <span className={styles.name} title={item.productName}>{item.productName}</span>
          {featured && <span className={styles.star} title='Producto destacado'>★ Destacado</span>}
          {tag !== '' && <span className={styles.badge}>{tag}</span>}
          {(item.productCategory ?? '') !== '' && <span className={styles.pill}>{item.productCategory}</span>}
          {inactive && <span className={styles.warn}>Inactivo en catálogo</span>}
          {missing && <span className={styles.warn}>Sin datos de catálogo</span>}
        </div>
        <span className={styles.description} title={description}>{description !== '' ? description : 'Sin descripción'}</span>

        <span className={styles.unit}>
          {quantityWithUnit(item.quantity, product?.measureUnit)} × {money(item.unitPrice)}
          {priceNotes.length > 0 && <span className={styles.muted}> · {priceNotes.join(' · ')}</span>}
        </span>

        {item.extras.length > 0 && (
          <ul className={styles.extras} aria-label='Adicionales'>
            {item.extras.map(extra => (
              <li key={extra.exPid} className={styles.extra}>
                <span>+ {extra.quantity} {extra.name}</span>
                {extra.unitPrice !== undefined && extra.unitPrice !== null && Number(extra.unitPrice) > 0 && (
                  <strong>{money(Number(extra.unitPrice) * extra.quantity)}</strong>
                )}
              </li>
            ))}
          </ul>
        )}
        {optionals.map(text => <span key={text} className={styles.optional}>{text}</span>)}
        {(item.comment ?? '') !== '' && (
          <span className={styles.comment}>
            <Icon icon='IconComment' size={13} color='currentColor' style={{ cursor: 'inherit' }} />
            “{item.comment}”
          </span>
        )}
        {voided && <span className={styles.voidReason}>Anulado{(item.voidReason ?? '') !== '' ? `: ${item.voidReason ?? ''}` : ''}</span>}
        {!voided && finance.catalogPrice !== null && (
          <span className={styles.drift} title='El precio del catálogo cambió después de agregar este producto'>
            Hoy en catálogo: {money(finance.catalogPrice)} c/u
          </span>
        )}

        {(barcode !== '' || sku !== '') && (
          <div className={styles.codes}>
            {barcode !== '' && (
              <button
                type='button'
                className={styles.barcodeButton}
                aria-expanded={expanded}
                aria-label={expanded ? 'Reducir código de barras' : 'Ampliar código de barras'}
                onClick={() => setExpanded(value => !value)}
              >
                <Barcode className={styles.barcode} height={expanded ? 44 : 18} moduleWidth={expanded ? 1.6 : 1} showValue={false} value={barcode} />
              </button>
            )}
            {barcode !== '' && (
              <span className={styles.codeRow}>
                <span className={styles.code} title={barcode}>{barcode}</span>
                <CopyToClipboard compact copiedMessage='Copiado' label='Copiar código de barras' showText={false} text={barcode} />
              </span>
            )}
            {sku !== '' && (
              <span className={styles.codeRow}>
                <span className={styles.sku}>SKU {sku}</span>
                <CopyToClipboard compact copiedMessage='Copiado' label='Copiar SKU' showText={false} text={sku} />
              </span>
            )}
          </div>
        )}
      </div>

      <div className={styles.side}>
        <strong className={styles.total}>{money(item.lineTotal)}</strong>
        {finance.savings > 0 && !voided && <span className={styles.savings}>Ahorra {money(finance.savings)}</span>}
        <div className={styles.lineActions}>
          {href !== null && (
            <a className={styles.iconButton} href={href} aria-label={`Ver ${item.productName} en el catálogo`} title='Ver producto'>
              <Icon icon='IconShowEye' size={15} color='currentColor' style={{ cursor: 'inherit' }} />
            </a>
          )}
          {onVoid !== undefined && (
            <button type='button' className={`${styles.iconButton} ${styles.danger}`} aria-label={`Anular ${item.productName}`} title='Anular' disabled={busy} onClick={onVoid}>
              <Icon icon='IconDelete' size={15} color='currentColor' style={{ cursor: 'inherit' }} />
            </button>
          )}
        </div>
      </div>
      {children}
    </li>
  )
}
