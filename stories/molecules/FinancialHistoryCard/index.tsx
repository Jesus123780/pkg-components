'use client'

import React from 'react'

import { useDateFormatter } from '../../../hooks/useDateFormatter'
import { Icon } from '../../atoms/Icon'
import { StatusTag, type StatusTone } from '../../atoms/StatusTag'
import { formatCashMinor } from '../../organisms/CashManagement'
import { describeFinancialActivity, type FinancialActivityEntry, type FinancialActivityKind } from '../FinancialActivityList'
import styles from './styles.module.css'

export interface FinancialHistoryCardProps {
  /** Refunds and cancellations of the sale, newest first. */
  items: readonly FinancialActivityEntry[]
  loading?: boolean
  /** Sale creation time; rendered as the first event of the timeline when present. */
  createdAt?: string | null
  /** DOM id so the page can scroll to the card. */
  id?: string
  title?: string
  /** Header toggles the timeline (disclosure). Default false keeps the card always open. */
  collapsible?: boolean
  /** Initial state when `collapsible`. Default false (collapsed). */
  defaultOpen?: boolean
  /** A correction replaced the sale: its refund reads as internal, not as money returned to the customer. */
  corrected?: boolean
}

const KIND_VIEW: Record<FinancialActivityKind, { icon: string, label: string, tone: StatusTone }> = {
  REFUND_COMPLETED: { icon: 'IconRefund', label: 'Completada', tone: 'success' },
  REFUND_PENDING: { icon: 'time', label: 'Pendiente', tone: 'pending' },
  REFUND_REJECTED: { icon: 'IconCancel', label: 'Rechazada', tone: 'expired' },
  ORDER_CANCELLED_UNPAID: { icon: 'IconCancel', label: 'Sin cobro', tone: 'failed' }
}

/**
 * Financial timeline of one sale: sale registration plus every refund and
 * cancellation. Presentation only; amounts come from the persisted read model.
 */
export const FinancialHistoryCard: React.FC<FinancialHistoryCardProps> = ({
  items, loading = false, createdAt, id, title = 'Historial financiero', collapsible = false, defaultOpen = false, corrected = false
}) => {
  const bodyId = React.useId()
  const [open, setOpen] = React.useState(!collapsible || defaultOpen)
  const expanded = !collapsible || open
  const { formatDateTime } = useDateFormatter()
  const titleId = `${id ?? 'financial-history'}-title`
  const hasCreation = createdAt != null && createdAt !== ''
  const empty = items.length === 0

  const headerContent = (
    <>
        <span className={styles.badge} aria-hidden='true'><Icon icon='IconHistory' size={16} color='currentColor' /></span>
        {collapsible ? <span id={titleId} className={styles.title}>{title}</span> : <h2 id={titleId} className={styles.title}>{title}</h2>}
        {!loading && !empty && <span className={styles.count}>{`${items.length} ${items.length === 1 ? 'movimiento' : 'movimientos'}`}</span>}
    </>
  )
  const content = (
    <>
      {loading && empty
        ? <p className={styles.state} role='status'>Consultando movimientos…</p>
        : (
          <ol className={styles.timeline} aria-label='Movimientos financieros'>
            {items.map(item => {
              const view = KIND_VIEW[item.kind]
              const { title: eventTitle } = describeFinancialActivity(item, corrected)
              const amount = item.kind === 'ORDER_CANCELLED_UNPAID' ? null : formatCashMinor(item.amountMinor)
              const who = item.actorName ?? item.actorId
              const details = [item.methodName, who].filter((value): value is string => value != null && value !== '')
              return (
                <li key={item.id} className={styles.event} data-tone={view.tone}>
                  <span className={styles.marker} aria-hidden='true'><Icon icon={view.icon} size={14} color='currentColor' /></span>
                  <div className={styles.body}>
                    <div className={styles.line}>
                      <strong className={styles.event_title}>{eventTitle}</strong>
                      {amount != null && <span className={styles.amount} data-tone={view.tone}>{item.kind === 'REFUND_COMPLETED' ? '− ' : ''}{amount}</span>}
                    </div>
                    <p className={styles.meta}>
                      <StatusTag label={view.label} tone={view.tone} size='sm' />
                      <time dateTime={item.occurredAt}>{formatDateTime(item.occurredAt, { fallback: '—' })}</time>
                      {details.length > 0 && <span>{details.join(' · ')}</span>}
                    </p>
                    {item.reason !== '' && <p className={styles.reason}>{item.reason}</p>}
                  </div>
                </li>
              )
            })}
            {hasCreation && (
              <li className={styles.event} data-tone='neutral'>
                <span className={styles.marker} aria-hidden='true'><Icon icon='IconShopping' size={14} color='currentColor' /></span>
                <div className={styles.body}>
                  <div className={styles.line}><strong className={styles.event_title}>Venta registrada</strong></div>
                  <p className={styles.meta}><time dateTime={createdAt}>{formatDateTime(createdAt, { fallback: '—' })}</time></p>
                </div>
              </li>
            )}
          </ol>
          )}
      {!loading && empty && <p className={styles.state}>Esta venta no tiene devoluciones ni cancelaciones.</p>}
    </>
  )

  return (
    <section
      id={id}
      className={styles.card}
      aria-labelledby={titleId}
      aria-busy={loading}
      data-empty={empty && !loading}
      data-collapsible={collapsible}
      data-open={expanded}
    >
      {collapsible
        ? (
          <h2 className={styles.heading}>
            <button
              type='button'
              className={styles.header}
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => { setOpen(current => !current) }}
            >
              {headerContent}
              <span className={styles.chevron} data-open={open} aria-hidden='true'><Icon icon='IconArrowBottom' size={12} color='currentColor' /></span>
            </button>
          </h2>
          )
        : <header className={styles.header}>{headerContent}</header>}
      {collapsible
        ? (
          <div id={bodyId} className={styles.collapse} data-open={open} inert={!open} aria-hidden={!open}>
            <div className={styles.collapseInner}>
              <div className={styles.collapseBody}>{content}</div>
            </div>
          </div>
          )
        : content}
    </section>
  )
}
