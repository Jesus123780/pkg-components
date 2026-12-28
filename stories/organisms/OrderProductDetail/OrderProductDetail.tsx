'use client'

import React, { useId, useState } from 'react'
import { Icon, Image, StatusTag, Text } from '../../atoms'
import { NumberFormat } from '../../atoms/NumberFormat'
import { formatNumber } from '../../../utils/numberLocale'
import { OrderProductBreakdown } from './OrderProductBreakdown'
import { defaultImage } from '../MiniCardProduct/normalizeImageName'
import { Options } from '../../molecules/Acordion'
import { PercentBadge } from '../../molecules/PercentBadge'
import { TreeConnector } from '../../molecules/TreeConnector'
import type {
  OrderProductAdjustment, OrderProductExtra, OrderProductLine, OrderProductVariant
} from './types'
import { quantityWithUnit } from '../../../utils/measureUnit'
import style from './OrderProductDetail.module.css'

export interface OrderProductActions {
  /** Opens the sold product in the catalog. */
  onOpenProduct?: (productId: string, product: OrderProductLine) => void
  /** Opens the product that owns an extra, to manage that extra. */
  onOpenExtra?: (productId: string, extraId: string | null, extra: OrderProductExtra) => void
  /** Opens the catalog entry of a chosen option (e.g. «De tomar: Cocacoa»). */
  onOpenOption?: (productId: string, option: OrderProductOptionRef) => void
}

export interface OrderProductOptionRef {
  groupId: string | null
  groupLabel: string
  optionId: string | null
  optionLabel: string
}

interface OrderProductDetailProps extends OrderProductActions {
  product: OrderProductLine
  currency?: string
  variant?: OrderProductVariant
  /** Opens the financial breakdown initially. Collapsed by default: progressive disclosure. */
  defaultBreakdownOpen?: boolean
  /** How extras are drawn: `'list'` (default, flat rows) or `'tree'` (nested under the product with connectors). */
  extrasLayout?: OrderProductExtrasLayout
  /**
   * Context-specific controls rendered under the product identity (e.g. a quantity selector).
   * A function receives the id of the visible disabled reason, to link it with `aria-describedby`.
   */
  actions?: React.ReactNode | ((context: OrderProductActionContext) => React.ReactNode)
  /** Marks the line as not actionable in the current context. The historical data stays visible, only dimmed. */
  disabled?: boolean
  /** Visible explanation of why the line is disabled. Shown only when `disabled` is true. */
  disabledReason?: string | null
  /** Shows `product.description` as one truncated line under the unit price. Off by default. */
  showDescription?: boolean
  /**
   * Where `actions` go. `'stacked'` (default): under the identity, indented with it.
   * `'bar'`: a full-width control bar under the line that, on wide lines, moves inline between
   * the identity and the amount so the line stays one row tall (POS cart).
   */
  actionsLayout?: 'stacked' | 'bar'
  /** Tag of a courtesy line. Defaults to «Cortesía»; `null` hides it (the POS cart already shows a pressed «Gratis» control). */
  courtesyLabel?: string | null
  /** Explanation under a courtesy line; `null` hides it. */
  courtesyNotice?: string | null
}

/** How the extras of a line are drawn. */
export type OrderProductExtrasLayout = 'list' | 'tree'

/** Information an `actions` render function needs to stay accessible. */
export interface OrderProductActionContext {
  /** DOM id of the visible disabled reason, when the line is disabled and has one. */
  describedBy?: string
}

/** Whether one line is actionable in the consumer's context, and why not. */
export interface OrderProductDisabledState {
  disabled: boolean
  reason?: string | null
}

const isPositive = (value: string | null | undefined): boolean => value != null && Number(value) > 0

function Money ({ value, currency, sign }: { value: string | null | undefined, currency?: string, sign?: 'additional' | 'deduction' }): React.ReactElement {
  return <span className={style.money}><NumberFormat value={value} currency={currency} sign={sign} hideZeroCents={false} /></span>
}

interface ExtraProps {
  extra: OrderProductExtra
  currency?: string
  productId?: string | null
  onOpenExtra?: OrderProductActions['onOpenExtra']
  /** `'tree'` renders the row as a `TreeConnector.Item`; otherwise a plain list item. */
  layout: OrderProductExtrasLayout
}

const DEFAULT_EXTRA_IMAGE = `/api/images/${defaultImage}`

/** Miniatura del complemento; sin imagen (o si falla) usa la imagen por defecto del sistema. */
function ExtraThumb ({ src, alt }: { src?: string | null, alt: string }): React.ReactElement | null {
  const [broken, setBroken] = useState(false)
  const [fallbackBroken, setFallbackBroken] = useState(false)
  const usingDefault = !src || broken
  if (usingDefault && fallbackBroken) return null

  return (
    <img
      className={style.extra_image}
      src={usingDefault ? DEFAULT_EXTRA_IMAGE : src}
      alt={alt}
      loading='lazy'
      onError={() => { if (usingDefault) setFallbackBroken(true); else setBroken(true) }}
    />
  )
}

function Extra ({ extra, currency, onOpenExtra, productId, layout }: ExtraProps): React.ReactElement {
  const struck = isPositive(extra.gross) && extra.gross !== extra.net
  const catalogId = extra.catalogProductId ?? productId
  const content = (
    <>
      <div className={style.extra_main}>
      <ExtraThumb src={extra.image} alt={extra.label} />
      <div className={style.extra_identity}>
        <Text as='span' size='sm' font='medium' breakWord>
          {extra.quantity != null && <span className={style.extra_quantity}>{formatNumber(extra.quantity)}×</span>} {extra.label}
        </Text>
        {extra.unitPrice != null && extra.quantity != null && extra.quantity > 1 && (
          <Text as='span' size='xs' color='gray-dark'><Money value={extra.unitPrice} currency={currency} /> / unidad</Text>
        )}
        {catalogId != null && onOpenExtra !== undefined && (
          <button type='button' className={style.link} onClick={() => onOpenExtra(catalogId, extra.catalogExtraId ?? null, extra)}>
            <span aria-hidden='true'><Icon icon='IconLink' size={12} color='currentColor' /></span>Ver en catálogo
          </button>
        )}
      </div>
      </div>
      <div className={style.extra_amount}>
        {struck && <del className={style.struck}><Money value={extra.gross} currency={currency} /></del>}
        <Text as='span' size='sm' font='semibold'>
          {struck && <span className={style.sr_only}>Neto del complemento </span>}
          <Money value={extra.net} currency={currency} sign={extra.net != null ? 'additional' : undefined} />
        </Text>
        {extra.recorded === true && <span className={style.recorded}>Registrado</span>}
      </div>
    </>
  )
  return layout === 'tree'
    ? <TreeConnector.Item className={style.extra}>{content}</TreeConnector.Item>
    : <li className={style.extra}>{content}</li>
}

function Adjustment ({ adjustment, currency }: { adjustment: OrderProductAdjustment, currency?: string }): React.ReactElement {
  const sign = adjustment.effect === 'SUBTRACT' ? 'deduction' : adjustment.effect === 'ADD' ? 'additional' : undefined
  return (
    <div className={style.row} data-effect={adjustment.effect}>
      <dt>
        {adjustment.label}
        {adjustment.rate != null && <span className={style.money}>{formatNumber(adjustment.rate, { maximumFractionDigits: 2 })}&nbsp;%</span>}
        {adjustment.percent != null && <span className={style.percent}><PercentBadge percentOverride={-adjustment.percent} precision={adjustment.percent % 1 === 0 ? 0 : 2} size='small' showSign={false} /></span>}
      </dt>
      <dd><Money value={adjustment.value} currency={currency} sign={sign} /></dd>
    </div>
  )
}

/**
 * One sold product line. Purely presentational: it formats the settled values it receives.
 * `actions`, `disabled` and `extrasLayout` let a context (e.g. refunds) add controls without
 * the line knowing that context's rules.
 */
export const OrderProductDetail = React.memo(function OrderProductDetail ({
  product, currency, variant = 'default', defaultBreakdownOpen = false, onOpenProduct, onOpenExtra, onOpenOption,
  extrasLayout = 'list', actions, disabled = false, disabledReason, showDescription = false, actionsLayout = 'stacked',
  courtesyLabel = 'Cortesía', courtesyNotice = 'Producto principal de cortesía. Los complementos conservan sus importes registrados.'
}: OrderProductDetailProps): React.ReactElement {
  const id = useId()
  const reason = disabled ? disabledReason?.trim() ?? '' : ''
  const reasonId = reason.length > 0 ? `${id}-disabled-reason` : undefined
  const actionContent = typeof actions === 'function' ? actions({ describedBy: reasonId }) : actions
  const [open, setOpen] = useState(defaultBreakdownOpen)
  const hasBreakdown = (product.financials?.groups.length ?? 0) > 0
  const struck = isPositive(product.productOriginalTotal) && product.productOriginalTotal !== product.productTotal
  const effectiveDiffers = product.originalUnitPrice != null && product.unitPrice != null && product.originalUnitPrice !== product.unitPrice
  const shownUnit = product.courtesy === true ? product.originalUnitPrice ?? product.unitPrice : product.unitPrice
  const note = product.note?.trim() ?? ''
  const description = showDescription ? product.description?.trim() ?? '' : ''
  const productId = product.productId ?? null
  const openProduct = productId !== null && product.catalog !== 'removed' ? onOpenProduct : undefined

  return (
    <article
      className={style.product} data-variant={variant} data-courtesy={product.courtesy === true} aria-label={product.name}
      data-disabled={disabled || undefined} aria-disabled={disabled || undefined} aria-describedby={reasonId}
      data-actions={actionsLayout === 'bar' ? 'bar' : undefined}
    >
      <div className={style.main}>
        <div className={style.thumbnail}>
          {product.image != null && product.image !== ''
            ? <Image src={product.image} alt={product.name} className={style.image} width='76' height='76' />
            : <span className={style.placeholder} aria-hidden='true'><Icon icon='IconBox' size={22} color='currentColor' /></span>}
        </div>
        <div className={style.identity}>
          <div className={style.heading}>
            <Text as='h4' size='md' font='medium' breakWord title={product.name}>{product.name}</Text>
            {product.courtesy === true && courtesyLabel != null && courtesyLabel !== '' && <StatusTag label={courtesyLabel} tone='submitted' size='sm' />}
            {product.catalog === 'removed' && <StatusTag label='Fuera del catálogo' tone='expired' size='sm' />}
            {product.catalog !== 'removed' && product.catalogState === 0 && <StatusTag label='Desactivado' tone='expired' size='sm' />}
          </div>
          <div className={style.meta}>
          {product.reference != null && product.reference !== '' && <Text as='p' size='sm' color='gray-dark' breakWord>Ref. {product.reference}</Text>}
          <Text as='p' size='sm' color='gray-dark' className={style.unit}>
            {product.quantity === null ? '—' : quantityWithUnit(formatNumber(product.quantity), product.measureUnit)} × <Money value={shownUnit} currency={currency} />
            <span className={style.unit_note} data-differs={product.courtesy === true || effectiveDiffers || undefined}>
              {product.courtesy === true || effectiveDiffers ? 'precio original por unidad' : 'precio por unidad'}
            </span>
          </Text>
          {description.length > 0 && <Text as='p' size='sm' color='gray-dark' className={style.description} title={description}>{description}</Text>}
          </div>
          {productId !== null && openProduct !== undefined && (
            <button type='button' className={style.link} onClick={() => openProduct(productId, product)}>
              <span aria-hidden='true'><Icon icon='IconLink' size={12} color='currentColor' /></span>Ver producto original
            </button>
          )}
        </div>
        <div className={style.amount}>
          <span className={style.amount_label}>{product.verified ? 'Neto del producto' : 'Bruto registrado'}</span>
          {struck && <del className={style.struck}><Money value={product.productOriginalTotal} currency={currency} /></del>}
          <strong className={style.amount_value}><Money value={product.productTotal} currency={currency} /></strong>
        </div>
      </div>

      {(reasonId !== undefined || (actionContent !== undefined && actionContent !== null && actionContent !== false)) && (
        <div className={style.actions}>
          {reasonId !== undefined && (
            <p id={reasonId} className={style.disabled_reason}>
              <StatusTag label='No disponible' tone='expired' size='sm' />
              <span>{reason}</span>
            </p>
          )}
          {actionContent}
        </div>
      )}

      {product.courtesy === true && courtesyNotice != null && courtesyNotice !== '' && <p className={style.notice} data-tone='success'>{courtesyNotice}</p>}
      {!product.verified && <p className={style.notice}>Desglose neto no verificado; se muestran datos registrados, sin distribuir descuentos.</p>}

      {product.choiceGroups.length > 0 && (
        <dl className={style.choices}>
          {product.choiceGroups.map(group => (
            <div key={group.id} className={style.choice_group}>
              <dt>{group.label}</dt>
              <dd>
                <ul>
                  {group.choices.map(choice => (
                    <li key={choice.id}>
                      {choice.label}
                      {onOpenOption !== undefined && product.productId != null && product.catalog !== 'removed' && (
                        <button
                          type='button'
                          className={style.link}
                          aria-label={`Ver ${choice.label} en el catálogo`}
                          onClick={() => onOpenOption(product.productId!, {
                            groupId: group.catalogOptionalId ?? null, groupLabel: group.label, optionId: choice.catalogId ?? null, optionLabel: choice.label
                          })}
                        >
                          <span aria-hidden='true'><Icon icon='IconLink' size={12} color='currentColor' /></span>Ver en catálogo
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      )}

      {product.extras.length > 0 && (
        <section className={style.extras} aria-label='Complementos' data-layout={extrasLayout}>
          <Text as='h5' size='sm' font='semibold' color='gray-dark'>Complementos</Text>
          {extrasLayout === 'tree'
            ? <TreeConnector className={style.extras_tree}>{product.extras.map(extra => <Extra key={extra.id} layout='tree' extra={extra} currency={currency} productId={product.productId} onOpenExtra={onOpenExtra} />)}</TreeConnector>
            : <ul>{product.extras.map(extra => <Extra key={extra.id} layout='list' extra={extra} currency={currency} productId={product.productId} onOpenExtra={onOpenExtra} />)}</ul>}
        </section>
      )}

      {note.length > 0 && (
        <p className={style.note}>
          <span aria-hidden='true'><Icon icon='IconComment' size={14} color='currentColor' /></span>
          <span><span className={style.sr_only}>Observación del producto. </span>{note}</span>
        </p>
      )}

      {(product.adjustments.length > 0 || product.lineTotal != null) && (
        <dl className={style.ledger}>
          {product.adjustments.map(adjustment => <Adjustment key={adjustment.key} adjustment={adjustment} currency={currency} />)}
          {product.lineTotal != null && (
            <div className={`${style.row} ${style.total}`}>
              <dt>Neto de la línea</dt>
              <dd><Money value={product.lineTotal} currency={currency} /></dd>
            </div>
          )}
        </dl>
      )}

      {hasBreakdown && (
        <Options variant='ghost' density='compact' motion index={`breakdown-${id}`} active={open}
          label={open ? 'Ocultar desglose financiero' : 'Ver desglose financiero'}
          className={style.disclosure} handleClick={() => setOpen(previous => !previous)}>
          {product.financials !== undefined && <OrderProductBreakdown financials={product.financials} currency={currency} />}
        </Options>
      )}
    </article>
  )
})

export interface OrderProductListProps extends OrderProductActions {
  products: readonly OrderProductLine[]
  currency?: string
  variant?: OrderProductVariant
  defaultBreakdownOpen?: boolean
  emptyMessage?: string
  /** Layout of the extras of every line. Defaults to `'list'`. */
  extrasLayout?: OrderProductExtrasLayout
  /** Per-line controls (see `OrderProductDetail.actions`). */
  renderActions?: (product: OrderProductLine, context: OrderProductActionContext) => React.ReactNode
  /** Per-line availability in the consumer's context. Lines are enabled when omitted. */
  isDisabled?: (product: OrderProductLine) => OrderProductDisabledState
}

/** Ordered collection of sold product lines sharing one presentation. */
export function OrderProductList ({
  products, currency, variant = 'default', defaultBreakdownOpen, emptyMessage = 'Esta venta no tiene productos registrados.', onOpenProduct, onOpenExtra, onOpenOption,
  extrasLayout, renderActions, isDisabled
}: OrderProductListProps): React.ReactElement {
  if (products.length === 0) return <p className={style.empty}>{emptyMessage}</p>
  return (
    <ul className={style.list} data-variant={variant}>
      {products.map(product => {
        const state = isDisabled?.(product)
        return (
          <li key={product.id} className={style.list_item}>
            <OrderProductDetail
              product={product} currency={currency} variant={variant} defaultBreakdownOpen={defaultBreakdownOpen} onOpenProduct={onOpenProduct} onOpenExtra={onOpenExtra} onOpenOption={onOpenOption}
              extrasLayout={extrasLayout} disabled={state?.disabled} disabledReason={state?.reason}
              actions={renderActions !== undefined ? context => renderActions(product, context) : undefined}
            />
          </li>
        )
      })}
    </ul>
  )
}
