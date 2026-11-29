import React from 'react'

import { formatCashMinor } from '../../organisms/CashManagement'
import styles from './styles.module.css'
import { useDateFormatter } from '../../../hooks/useDateFormatter'

export type FinancialActivityKind = 'REFUND_PENDING' | 'REFUND_COMPLETED' | 'REFUND_REJECTED' | 'ORDER_CANCELLED_UNPAID'

export interface FinancialActivityEntry {
  id: string
  kind: FinancialActivityKind
  scope: 'TOTAL' | 'PARTIAL' | null
  cancellation: boolean
  saleReference: string
  amountMinor: string
  methodName: string | null
  occurredAt: string
  actorName: string | null
  actorId?: string
  reason: string
}

interface FinancialActivityListProps {
  items: readonly FinancialActivityEntry[]
  /** Opens the sale detail; the action is hidden when omitted (e.g. inside the detail). */
  onOpenSale?: (saleReference: string) => void
  /** Ids already seen by this user; others get a "new" mark. */
  unseenIds?: ReadonlySet<string>
  loading?: boolean
  emptyText?: string
  timeZone?: string
}

/** Title and tone of a notification; the title states what happened to the money. */
export function describeFinancialActivity (item: FinancialActivityEntry): { title: string, tone: 'success' | 'warning' | 'neutral' } {
  switch (item.kind) {
    case 'REFUND_COMPLETED':
      if (item.cancellation) return { title: 'Venta cancelada y reembolsada', tone: 'success' }
      return { title: item.scope === 'TOTAL' ? 'Devolución total realizada' : 'Devolución parcial realizada', tone: 'success' }
    case 'REFUND_PENDING':
      return { title: 'Reembolso pendiente de confirmar', tone: 'warning' }
    case 'REFUND_REJECTED':
      return { title: 'Reembolso rechazado', tone: 'neutral' }
    case 'ORDER_CANCELLED_UNPAID':
      return { title: 'Pedido cancelado sin cobro', tone: 'neutral' }
  }
}

/**
 * Refunds and cancellations as a readable feed. Presentation only: data comes
 * from getFinancialActivity, so the header panel and the order history match.
 */
export const FinancialActivityList: React.FC<FinancialActivityListProps> = ({
  items,
  onOpenSale,
  unseenIds,
  loading = false,
  emptyText = 'Sin devoluciones ni cancelaciones recientes.',
  timeZone
}) => {
  const { formatDateTime, formatDateIntl } = useDateFormatter()
  // An explicit timeZone prop still wins over the store setting.
  const formatWhen = (iso: string): string => timeZone !== undefined && timeZone !== ''
    ? formatDateIntl(iso, { timeZone, dateStyle: 'medium', timeStyle: 'short' }, { fallback: '—' })
    : formatDateTime(iso, { fallback: '—' })
  if (loading && items.length === 0) return <p className={styles.state} role='status'>Consultando actividad…</p>
  if (items.length === 0) return <p className={styles.state}>{emptyText}</p>

  return (
    <ul className={styles.list} aria-label='Actividad financiera'>
      {items.map(item => {
        const { title, tone } = describeFinancialActivity(item)
        const unseen = unseenIds?.has(item.id) === true
        const amount = item.kind === 'ORDER_CANCELLED_UNPAID' ? null : formatCashMinor(item.amountMinor)

        return (
          <li className={styles.item} data-tone={tone} key={item.id}>
            <div className={styles.head}>
              <strong className={styles.title}>{title}</strong>
              {unseen && <span className={styles.unseen}>Nuevo</span>}
            </div>
            <dl className={styles.facts}>
              <div><dt>Venta</dt><dd>{item.saleReference}</dd></div>
              {amount && <div><dt>{item.kind === 'REFUND_COMPLETED' ? 'Devuelto' : 'Importe'}</dt><dd>{amount}</dd></div>}
              {item.methodName && <div><dt>Método</dt><dd>{item.methodName}</dd></div>}
              <div><dt>Fecha</dt><dd><time dateTime={item.occurredAt}>{formatWhen(item.occurredAt)}</time></dd></div>
              {(item.actorName ?? item.actorId) && <div><dt>Responsable</dt><dd>{item.actorName ?? item.actorId}</dd></div>}
            </dl>
            {item.reason && <p className={styles.reason}>{item.reason}</p>}
            {onOpenSale && (
              <button className={styles.action} onClick={() => onOpenSale(item.saleReference)} type='button'>
                Ver venta
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
