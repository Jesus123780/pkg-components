import React, { memo, useId, useMemo, useState } from 'react'

import { Icon } from '../../atoms/Icon'
import { StatusTag, type StatusTone } from '../../atoms/StatusTag'
import { formatCashMinor } from '../../organisms/CashManagement'
import { Skeleton } from '../Skeleton'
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

/**
 * Title and tone of a notification; the title states what happened to the money.
 * `corrected`: a correction replaced the sale, so its refund is internal and the customer got nothing back through it.
 */
export function describeFinancialActivity (item: FinancialActivityEntry, corrected = false): { title: string, tone: 'success' | 'warning' | 'neutral' } {
  switch (item.kind) {
    case 'REFUND_COMPLETED':
      if (item.cancellation) return { title: 'Venta cancelada y reembolsada', tone: 'success' }
      if (corrected) return { title: 'Revertida por la corrección', tone: 'neutral' }
      return { title: item.scope === 'TOTAL' ? 'Devolución total realizada' : 'Devolución parcial realizada', tone: 'success' }
    case 'REFUND_PENDING':
      return { title: 'Reembolso pendiente de confirmar', tone: 'warning' }
    case 'REFUND_REJECTED':
      return { title: 'Reembolso rechazado', tone: 'neutral' }
    case 'ORDER_CANCELLED_UNPAID':
      return { title: 'Pedido cancelado sin cobro', tone: 'neutral' }
  }
}

/** Nature of the movement (what it is). Drives the icon and its tinted container. */
export type FinancialActivityNature = 'refund' | 'cancellation'

export interface FinancialActivityPresentation {
  /** What the movement is, without its result ("Devolución total"). */
  type: string
  nature: FinancialActivityNature
  /** Result of the movement, shown apart from its type. */
  outcome: { label: string, tone: StatusTone }
  /** Label of the amount, or null when no money moved. */
  amountLabel: string | null
}

/**
 * Splits a movement into type and result, so a successful refund reads as
 * "Devolución total" + "Realizada" instead of mixing both in one color.
 */
export function presentFinancialActivity (item: FinancialActivityEntry): FinancialActivityPresentation {
  switch (item.kind) {
    case 'REFUND_COMPLETED':
      return {
        type: item.cancellation ? 'Venta cancelada' : item.scope === 'TOTAL' ? 'Devolución total' : 'Devolución parcial',
        nature: item.cancellation ? 'cancellation' : 'refund',
        outcome: { label: item.cancellation ? 'Reembolsada' : 'Realizada', tone: 'success' },
        amountLabel: 'Devuelto'
      }
    case 'REFUND_PENDING':
      return { type: 'Reembolso', nature: 'refund', outcome: { label: 'Por confirmar', tone: 'pending' }, amountLabel: 'Importe' }
    case 'REFUND_REJECTED':
      return { type: 'Reembolso', nature: 'refund', outcome: { label: 'Rechazado', tone: 'failed' }, amountLabel: 'Importe' }
    case 'ORDER_CANCELLED_UNPAID':
      return { type: 'Pedido cancelado', nature: 'cancellation', outcome: { label: 'Sin cobro', tone: 'expired' }, amountLabel: null }
  }
}

const NATURE_ICON: Record<FinancialActivityNature, string> = {
  refund: 'IconRefund',
  cancellation: 'IconCancel'
}

interface ItemProps {
  item: FinancialActivityEntry
  unseen: boolean
  time: string
  onOpenSale?: (saleReference: string) => void
}

const FinancialActivityItem = memo(function FinancialActivityItem ({ item, unseen, time, onOpenSale }: ItemProps) {
  const [expanded, setExpanded] = useState(false)
  const detailsId = useId()
  const { type, nature, outcome, amountLabel } = presentFinancialActivity(item)
  const amount = amountLabel === null ? null : formatCashMinor(item.amountMinor)
  const actor = item.actorName ?? item.actorId ?? null
  const hasDetails = actor !== null || item.reason !== ''

  return (
    <li className={styles.item} data-unseen={unseen}>
      <span className={styles.bubble} data-nature={nature} aria-hidden='true'>
        <Icon icon={NATURE_ICON[nature]} size={18} color='currentColor' />
      </span>

      <div className={styles.body}>
        <div className={styles.row}>
          <p className={styles.title}>
            {unseen && <span className={styles.unseenDot}><span className={styles.srOnly}>Nuevo</span></span>}
            <span>{type}</span>
          </p>
          {amount !== null && (
            <p className={styles.amount}>
              <span className={styles.srOnly}>{amountLabel}: </span>
              <span className={styles.amountValue}>{amount}</span>
            </p>
          )}
        </div>

        <div className={styles.row}>
          <p className={styles.meta}>
            <span className={styles.reference}>{item.saleReference}</span>
            {item.methodName != null && item.methodName !== '' && <><span className={styles.sep} aria-hidden='true'>·</span><span>{item.methodName}</span></>}
          </p>
          <StatusTag tone={outcome.tone} label={outcome.label} size='sm' hideIcon />
        </div>

        <div className={styles.footer}>
          <time className={styles.time} dateTime={item.occurredAt}>{time}</time>
          <div className={styles.actions}>
            {hasDetails && (
              <button
                type='button'
                className={styles.link}
                aria-expanded={expanded}
                aria-controls={detailsId}
                onClick={() => setExpanded(value => !value)}
              >
                {expanded ? 'Ocultar' : 'Detalles'}
                <span className={styles.chevron} data-open={expanded} aria-hidden='true'>
                  <Icon icon='IconArrowBottom' size={9} color='currentColor' />
                </span>
              </button>
            )}
            {onOpenSale != null && (
              <button
                type='button'
                className={`${styles.link} ${styles.primaryLink}`}
                onClick={() => onOpenSale(item.saleReference)}
                aria-label={`Ver venta ${item.saleReference}`}
              >
                Ver venta
                <span className={styles.arrow} aria-hidden='true'>
                  <Icon icon='IconArrowRight' size={14} color='currentColor' />
                </span>
              </button>
            )}
          </div>
        </div>

        {hasDetails && (
          <dl className={styles.details} id={detailsId} hidden={!expanded}>
            {actor !== null && <div><dt>Responsable</dt><dd>{actor}</dd></div>}
            {item.reason !== '' && <div><dt>Motivo</dt><dd>{item.reason}</dd></div>}
          </dl>
        )}
      </div>
    </li>
  )
})

const DAY_MS = 86_400_000

interface Group {
  key: string
  label: string
  entries: Array<{ item: FinancialActivityEntry, time: string }>
}

/**
 * Refunds and cancellations as a banking-style feed grouped by day. Presentation
 * only: data comes from getFinancialActivity, so the header panel and the order
 * history match.
 */
export const FinancialActivityList: React.FC<FinancialActivityListProps> = ({
  items,
  onOpenSale,
  unseenIds,
  loading = false,
  emptyText = 'Sin devoluciones ni cancelaciones recientes.',
  timeZone
}) => {
  const { formatTime, formatDateIntl, toLocalYMD } = useDateFormatter()
  // An explicit timeZone prop still wins over the store setting.
  const override = timeZone !== undefined && timeZone !== ''

  const groups = useMemo(() => {
    const dayKey = (input: string | number): string => override
      ? formatDateIntl(input, { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
      : toLocalYMD(input)
    const now = Date.now()
    const today = dayKey(now)
    const yesterday = dayKey(now - DAY_MS)
    const byKey = new Map<string, Group>()
    for (const item of items) {
      const key = dayKey(item.occurredAt)
      let group = byKey.get(key)
      if (group === undefined) {
        const label = key === today
          ? 'Hoy'
          : key === yesterday
            ? 'Ayer'
            : formatDateIntl(item.occurredAt, { ...(override && { timeZone }), weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, { fallback: 'Sin fecha' })
        group = { key, label, entries: [] }
        byKey.set(key, group)
      }
      const time = override
        ? formatDateIntl(item.occurredAt, { timeZone, hour: '2-digit', minute: '2-digit' }, { fallback: '—' })
        : formatTime(item.occurredAt, { fallback: '—' })
      group.entries.push({ item, time })
    }
    return Array.from(byKey.values())
  }, [items, override, timeZone, formatDateIntl, formatTime, toLocalYMD])

  if (loading && items.length === 0) {
    return (
      <div className={styles.loading} role='status' aria-label='Consultando actividad'>
        {[0, 1, 2].map(index => (
          <div className={styles.skeletonRow} key={index}>
            <Skeleton width={36} height={36} borderRadius='10px' />
            <div className={styles.skeletonText}>
              <Skeleton height={12} width='60%' borderRadius='6px' />
              <Skeleton height={10} width='40%' borderRadius='6px' />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <span className={styles.emptyIcon} aria-hidden='true'>
          <Icon icon='IconRefund' size={20} color='currentColor' />
        </span>
        <p className={styles.emptyText}>{emptyText}</p>
      </div>
    )
  }

  return (
    <div className={styles.feed}>
      {groups.map(group => (
        <section className={styles.group} key={group.key} aria-label={group.label}>
          <h4 className={styles.groupTitle}>{group.label}</h4>
          <ul className={styles.list}>
            {group.entries.map(({ item, time }) => (
              <FinancialActivityItem
                key={item.id}
                item={item}
                time={time}
                unseen={unseenIds?.has(item.id) === true}
                onOpenSale={onOpenSale}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
