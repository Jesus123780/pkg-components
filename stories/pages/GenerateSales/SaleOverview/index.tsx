import Link from 'next/link'
import React from 'react'

import { numberFormat } from '../../../../utils'
import { Icon } from '../../../atoms/Icon'
import { StatusTag, type StatusTone } from '../../../atoms/StatusTag'
import { PercentBadge } from '../../../molecules/PercentBadge'
import styles from './styles.module.css'

export interface SaleOverviewLink {
  label: string
  href: string
}

/** Context of the sale supplied by the container (cash shift, shortcuts). */
export interface SaleOverviewView {
  /** Cash shift state, e.g. `{ label: 'Caja abierta', tone: 'success', detail: 'Caja 1' }`. */
  cash?: { label: string, tone: StatusTone, detail?: string | null, href?: string | null } | null
  /** Shortcuts opened in another tab so the cart is never lost. */
  links?: SaleOverviewLink[]
}

export interface SaleOverviewProps {
  overview?: SaleOverviewView | null
  /** Distinct lines in the cart. */
  lines: number
  /** Total units in the cart. */
  units: number
  /** Selected payment method name; null when none is selected. */
  paymentMethod: string | null
  discountType?: 'PERCENT' | 'AMOUNT' | string
  discountPercent?: number
  discountAmount?: number
}

/**
 * Sale at a glance above the POS actions (one compact row): discount, payment
 * method, cash shift and shortcuts. Cart size is already in the counter badge
 * (announced in the group label only). Each state is a {@link StatusTag} (icon + text);
 * links carry the link icon and open in a new tab.
 */
export const SaleOverview: React.FC<SaleOverviewProps> = ({
  overview,
  lines,
  units,
  paymentMethod,
  discountType = 'PERCENT',
  discountPercent = 0,
  discountAmount = 0
}) => {
  const percent = Number(discountPercent)
  const amount = Number(discountAmount)
  const hasPercent = discountType !== 'AMOUNT' && Number.isFinite(percent) && percent > 0
  const hasAmount = discountType === 'AMOUNT' && Number.isFinite(amount) && amount > 0
  const links = overview?.links ?? []

  return (
    <div className={styles.overview} aria-label={`Resumen de la venta: ${lines} ${lines === 1 ? 'producto' : 'productos'}, ${units} ${units === 1 ? 'unidad' : 'unidades'}`} role='group'>
      <ul className={styles.tags}>
        {hasPercent && (
          <li className={styles.discount} title='Descuento aplicado'>
            <PercentBadge percentOverride={-percent} precision={percent % 1 === 0 ? 0 : 2} size='small' showSign={false} />
          </li>
        )}
        {hasAmount && (
          <li>
            <StatusTag size='sm' tone='review' label={`Descuento ${numberFormat(amount)}`} />
          </li>
        )}
        <li className={styles.payment}>
          <span className={styles.paymentLabel}>Pago</span>
          {paymentMethod != null
            ? <span className={styles.paymentValue}>{paymentMethod}</span>
            : <span className={styles.paymentMissing}>Sin seleccionar</span>}
        </li>
        {overview?.cash != null && (() => {
          const cashLabel = overview.cash.detail != null && overview.cash.detail !== '' ? `${overview.cash.label} · ${overview.cash.detail}` : overview.cash.label
          const tag = <StatusTag size='sm' tone={overview.cash.tone} label={cashLabel} />
          return (
            <li>
              {overview.cash.href != null && overview.cash.href !== ''
                ? (
                  <Link
                    className={styles.cashLink}
                    href={overview.cash.href}
                    aria-label={`${cashLabel}. Abrir caja`}
                    title='Abrir caja'
                  >
                    {tag}
                    <Icon icon='IconLink' size={14} color='currentColor' style={{ cursor: 'inherit' }} />
                  </Link>
                  )
                : tag}
            </li>
          )
        })()}
      </ul>
      {links.length > 0 && (
        <nav className={styles.links} aria-label='Accesos de la venta'>
          {links.map(link => (
            <Link key={link.href} className={styles.link} href={link.href}>
              <Icon icon='IconLink' size={14} color='currentColor' style={{ cursor: 'inherit' }} />
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}
