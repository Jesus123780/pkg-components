'use client'

import React, { useId, useState } from 'react'
import { Icon } from '../../atoms/Icon'
import { StatusTag } from '../../atoms/StatusTag'
import { NumberFormat } from '../../atoms/NumberFormat'
import { formatNumber } from '../../../utils/numberLocale'
import { QuantityButtonFloat } from '../../molecules/QuantityButtonFloat'
import { NewSelect } from '../../molecules/Inputs/InputSelect.js/NewSelect'
import { OrderProductList } from '../OrderProductDetail'
import type { OrderProductActionContext, OrderProductDisabledState, OrderProductLine } from '../OrderProductDetail'
import type { RefundLineBlockReason, RefundLineState, RefundProductListProps } from './types'
import style from './RefundProductList.module.css'

/** Default explanation per block reason, used when the backend sends no `blockedMessage`. */
/** Texto del aviso "Sin reintegro a inventario" cuando la línea no informa el motivo. */
export const NO_RESTOCK_FALLBACK_TITLE = 'El dinero se devuelve, pero el producto no vuelve al inventario.'

export const REFUND_BLOCK_MESSAGES: Readonly<Record<RefundLineBlockReason, string>> = {
  NO_REMAINING: 'Ya se devolvió o está en proceso toda la cantidad vendida.',
  PENDING_REFUND: 'Tiene una solicitud de devolución pendiente.',
  UNMATCHED_LINE: 'No se encontró el registro de esta línea para devolverla.',
  NOT_REFUNDABLE: 'Este producto no admite devolución.'
}

/**
 * Upper bound of the selector: a non-negative integer from the received remaining quantity.
 * @param line refund state of the line
 * @returns maximum selectable quantity
 */
export const maxRefundQuantity = (line: RefundLineState): number =>
  Number.isFinite(line.remainingQuantity) ? Math.max(0, Math.floor(line.remainingQuantity)) : 0

/**
 * Bounds a requested quantity to `[0, max]` as an integer. Non-finite input becomes 0.
 * @param quantity requested quantity
 * @param max upper bound
 * @returns clamped integer
 */
export const clampRefundQuantity = (quantity: number, max: number): number =>
  Number.isFinite(quantity) ? Math.min(max, Math.max(0, Math.trunc(quantity))) : 0

/**
 * Block reason of a sold line: missing state is `UNMATCHED_LINE`, the backend reason wins,
 * and nothing left to refund is `NO_REMAINING`.
 * @param line refund state, if the line was matched
 * @returns reason, or null when the line can be refunded
 */
export const resolveRefundBlock = (line: RefundLineState | undefined): RefundLineBlockReason | null => {
  if (line === undefined) return 'UNMATCHED_LINE'
  if (line.blockedReason != null) return line.blockedReason
  return maxRefundQuantity(line) <= 0 ? 'NO_REMAINING' : null
}

const plural = (count: number, one: string, many: string): string => `${formatNumber(count)} ${count === 1 ? one : many}`

/**
 * Refundable amount in minor units, or null when absent or not an integer string.
 * @param minor amount in minor units
 * @returns bigint minor amount or null
 */
const parseRefundable = (minor: string | null | undefined): bigint | null => {
  const text = minor?.trim() ?? ''
  return /^-?\d+$/.test(text) ? BigInt(text) : null
}

interface DispositionFieldProps {
  product: OrderProductLine
  line: RefundLineState | undefined
  dispositions: NonNullable<RefundProductListProps['dispositions']>
  locked: boolean
  baseId: string
  /** Id of the line's disabled reason, if any. */
  describedBy?: string
}

/**
 * Disposition selector of one line. Options listed in `line.disabledDispositions` are disabled and
 * `line.dispositionHint` is shown next to the select (icon + text, linked by `aria-describedby`).
 * A current value that is disabled is never replaced here: the container decides; the select is
 * marked `aria-invalid` and the hint switches to a warning tone.
 */
/** Visible explanation of the line's destination restriction; linked to the select by id. */
function DispositionHint ({ line, invalid, id }: { line: RefundLineState | undefined, invalid: boolean, id: string }): React.ReactElement | null {
  const hint = line?.dispositionHint?.trim() ?? ''
  if (hint.length === 0) return null
  return (
    <p id={id} className={style.disposition_hint} data-tone={invalid ? 'warning' : 'info'}>
      <span aria-hidden='true'><Icon icon={invalid ? 'IconWarning' : 'IconInfo'} size={14} color='currentColor' style={{ cursor: 'inherit' }} /></span>
      <span>{hint}</span>
    </p>
  )
}

function DispositionField ({ product, line, dispositions, locked, baseId, describedBy }: DispositionFieldProps): React.ReactElement {
  const value = dispositions.value[product.id] ?? ''
  const disabledValues = new Set(line?.disabledDispositions ?? [])
  const hint = line?.dispositionHint?.trim() ?? ''
  const hintId = hint.length > 0 ? `${baseId}-disposition-hint` : undefined
  const invalid = value !== '' && disabledValues.has(value)

  return (
    <div className={style.disposition_field}>
      <div className={style.disposition} data-invalid={invalid || undefined}>
        <NewSelect
          id={`${baseId}-disposition`}
          ariaLabel={`Destino de ${product.name}`}
          options={dispositions.options as DispositionOption[]}
          value={value}
          optionName='label'
          getOptionValue={option => option.value}
          getOptionLabel={option => option.label}
          getOptionDisabled={option => disabledValues.has(option.value)}
          autoSelectDefault={false}
          placeholder='Destino'
          disabled={locked}
          error={invalid}
          ariaDescribedBy={[hintId, describedBy].filter(Boolean).join(' ') || undefined}
          onValueChange={next => { if (typeof next === 'string') dispositions.onChange(product.id, next) }}
        />
      </div>
    </div>
  )
}

interface DispositionOption { value: string, label: string }

interface LineQuantityProps {
  label: string
  selected: number
  max: number
  locked: boolean
  onChange: (quantity: number) => void
}

/** Compact stepper (same as the product mini card): − n + with tap-to-type; the value is clamped by the caller. */
function LineQuantity ({ label, selected, max, locked, onChange }: LineQuantityProps): React.ReactElement {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(selected)
  return (
    <QuantityButtonFloat
      open editable editing={editing} quantity={editing ? draft : selected} label={label} disabled={locked}
      disableDecrement={selected <= 0} disableIncrement={selected >= max}
      handleIncrement={() => { onChange(selected + 1) }}
      handleDecrement={() => { onChange(selected - 1) }}
      handleToggleEditingStatus={() => { setDraft(selected); setEditing(true) }}
      // El borrador tampoco supera lo disponible: nunca se ve una cantidad que no se puede devolver.
      handleChangeQuantity={event => { setDraft(clampRefundQuantity(event.target.value, max)) }}
      handleSuccessUpdateQuantity={() => { onChange(draft); setEditing(false) }}
      handleCancelUpdateQuantity={() => { setEditing(false) }}
    />
  )
}

interface LineControlsProps {
  product: OrderProductLine
  line: RefundLineState | undefined
  blocked: boolean
  context: OrderProductActionContext
  props: RefundProductListProps
  listId: string
}

/**
 * Availability as the primary fact of the line, secondary facts as chips, and the quantity and
 * disposition controls. A line with a selected quantity is marked `data-selected` so the list can
 * tint the whole row (accent plus the visible "N a devolver" text, never color alone).
 */
function LineControls ({ product, line, blocked, context, props, listId }: LineControlsProps): React.ReactElement {
  const { selection, onChangeQuantity, mode, dispositions, currency, disabled = false } = props
  const baseId = `${listId}-${product.id}`
  const metaId = `${baseId}-meta`
  const describedBy = [line !== undefined ? metaId : undefined, context.describedBy].filter(Boolean).join(' ')
  const max = line !== undefined ? maxRefundQuantity(line) : 0
  const selected = selection[product.id] ?? 0
  const locked = blocked || disabled
  const change = (quantity: number): void => {
    if (locked || mode !== 'SELECTED') return
    const next = clampRefundQuantity(quantity, max)
    if (next !== selected) onChangeQuantity(product.id, next)
  }
  const amount = line !== undefined ? parseRefundable(line.refundableMinor) : null
  const label = `Cantidad a devolver de ${product.name}`
  const isSelected = !blocked && selected > 0
  const noRestock = !blocked && (line?.disabledDispositions ?? []).includes('RESTOCK')
  // 2.2: el motivo real lo trae `dispositionHint` (sin control de stock, producto inexistente o de otro comercio…);
  // sin él, un texto neutro que no afirma una causa.
  const restockHint = line?.dispositionHint?.trim() ?? ''
  const noRestockTitle = restockHint !== '' ? restockHint : NO_RESTOCK_FALLBACK_TITLE
  // Sin unidades por devolver no hay condición que elegir: un select vacío solo confunde.
  const showDisposition = dispositions !== undefined && !blocked && max > 0

  return (
    <div className={style.controls} data-selected={isSelected || undefined}>
      <div className={style.summary}>
        {line !== undefined && (
          <div id={metaId} className={style.meta}>
            <p className={style.availability}>{formatNumber(max)} de {formatNumber(line.soldQuantity)} {max === 1 && line.soldQuantity === 1 ? 'disponible' : 'disponibles'}</p>
            <ul className={style.details}>
              {line.returnedQuantity > 0 && <li className={style.detail}><StatusTag tone='submitted' size='sm' label={plural(line.returnedQuantity, 'devuelta', 'devueltas')} title='Unidades ya devueltas en devoluciones completadas' /></li>}
              {line.pendingQuantity > 0 && <li className={style.detail}><StatusTag tone='pending' size='sm' label={plural(line.pendingQuantity, 'pendiente', 'pendientes')} title='Unidades en solicitudes de devolución pendientes' /></li>}
              {noRestock && <li className={style.detail}><StatusTag tone='review' size='sm' label='Sin reintegro a inventario' title={noRestockTitle} /></li>}
              {amount !== null && <li className={style.detail}>Reembolsable <strong className={style.money}><NumberFormat value={amount} currency={currency} hideZeroCents={false} /></strong></li>}
            </ul>
          </div>
        )}
      </div>
      <div className={style.inputs}>
        {mode === 'SELECTED' && !blocked
          ? (
            <div role='group' aria-label={`Devolución de ${product.name}`} aria-describedby={describedBy} className={style.quantity}>
              <span className={style.field_label} aria-hidden='true'>A devolver</span>
              <LineQuantity label={label} selected={selected} max={max} locked={locked} onChange={change} />
            </div>
            )
          : blocked
            ? null
            : (
            <p className={style.readonly} aria-describedby={context.describedBy}>
              <span className={style.readonly_label}>A devolver</span>
              <strong className={style.money}>{formatNumber(selected)}</strong>
              {mode === 'FULL_REMAINING' && <span className={style.readonly_hint}>Todo lo disponible</span>}
            </p>
              )}
        {showDisposition && (
          <DispositionField
            product={product} line={line} dispositions={dispositions} locked={locked}
            baseId={baseId} describedBy={context.describedBy}
          />
        )}
      </div>
      {showDisposition && <DispositionHint line={line} id={`${baseId}-disposition-hint`} invalid={(line?.disabledDispositions ?? []).includes(dispositions.value[product.id] ?? '')} />}
    </div>
  )
}

/**
 * Refund selection over the sold lines of an order. Composes `OrderProductList` (extras as a
 * plain list, no tree connectors) and adds, per line, availability, a clamped quantity selector and an optional
 * disposition. Lines without refund state stay visible and blocked (`UNMATCHED_LINE`).
 * Refund states without a sold product are not rendered: they cannot be identified, so a
 * visible notice reports how many were left out.
 */
export function RefundProductList (props: RefundProductListProps): React.ReactElement {
  const { products, lines, currency, emptyMessage = 'Esta venta no tiene productos para devolver.', variant = 'dense', onOpenProduct, onOpenExtra } = props
  const listId = useId()
  const productIds = new Set(products.map(product => product.id))
  const orphans = Object.keys(lines).filter(id => !productIds.has(id)).length

  const blockOf = (product: OrderProductLine): OrderProductDisabledState => {
    const line = lines[product.id]
    const reason = resolveRefundBlock(line)
    if (reason === null) return { disabled: false }
    const message = line?.blockedMessage?.trim() ?? ''
    return { disabled: true, reason: message.length > 0 ? message : REFUND_BLOCK_MESSAGES[reason] }
  }

  return (
    <div className={style.refund}>
      {orphans > 0 && (
        <p className={style.notice} role='note'>
          {orphans === 1
            ? '1 línea de devolución no corresponde a un producto de esta venta y no se muestra.'
            : `${formatNumber(orphans)} líneas de devolución no corresponden a productos de esta venta y no se muestran.`}
        </p>
      )}
      <OrderProductList
        products={products}
        currency={currency}
        variant={variant}
        emptyMessage={emptyMessage}
        extrasLayout='list'
        onOpenProduct={onOpenProduct}
        onOpenExtra={onOpenExtra}
        isDisabled={blockOf}
        renderActions={(product, context) => (
          <LineControls product={product} line={lines[product.id]} blocked={resolveRefundBlock(lines[product.id]) !== null} context={context} props={props} listId={listId} />
        )}
      />
    </div>
  )
}
