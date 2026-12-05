import React from 'react'

import { Tag } from '../../atoms'
import { elapsedLabel, minutesSince, money, unitsOf, WAIT_WARNING_MINUTES } from './helpers'
import styles from './pending-orders.module.css'
import type { PendingOrderListItem, PendingOrderStatus } from './types'

export const STATUS_TAG: Record<PendingOrderStatus, { label: string, background: 'warning-light' | 'secondary-light' | 'success-light' | 'gray-light', color: 'warning' | 'secondary' | 'success' | 'gray' }> = {
  PENDING: { label: 'En espera', background: 'warning-light', color: 'warning' },
  IN_PROGRESS: { label: 'En curso', background: 'secondary-light', color: 'secondary' },
  COMPLETED: { label: 'Cobrada', background: 'success-light', color: 'success' },
  CANCELLED: { label: 'Cancelada', background: 'gray-light', color: 'gray' }
}

interface OrderRowProps {
  order: PendingOrderListItem
  selected: boolean
  focusable?: boolean
  now: number
  onSelect: (orderId: string) => void
  onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void
}

/**
 * Fila de la lista de espera: lo que el cajero necesita para reconocer la
 * orden de un vistazo (ticket, espera, cliente/referencia, unidades, total, estado).
 * @param props Orden y estado de selección.
 * @returns Opción del listbox.
 */
export const OrderRow: React.FC<OrderRowProps> = ({ order, selected, focusable, now, onSelect, onKeyDown }) => {
  const status = STATUS_TAG[order.status]
  const locked = order.lockedByOther === true
  const units = unitsOf(order.products)
  const waited = minutesSince(order.createdAt, now)
  const who = [order.reference, order.customer?.name].filter(value => (value ?? '') !== '').join(' · ')

  return (
    <button
      type='button'
      role='option'
      id={`pending-order-${order.id}`}
      aria-selected={selected}
      tabIndex={selected || focusable ? 0 : -1}
      className={styles.row}
      data-selected={selected}
      onClick={() => { onSelect(order.id) }}
      onKeyDown={onKeyDown}
    >
      <span className={styles.rowLine}>
        <span className={styles.rowTicket}>{order.ticket}</span>
        <span className={styles.rowWait} data-late={waited >= WAIT_WARNING_MINUTES} title='Tiempo en espera'>
          {elapsedLabel(order.createdAt, now)}
        </span>
      </span>
      <span className={styles.rowWho}>{who !== '' ? who : 'Sin referencia'}</span>
      <span className={styles.rowLine}>
        <span className={styles.rowMeta}>
          <Tag
            label={locked ? 'En otro dispositivo' : status.label}
            backgroundColor={locked ? 'secondary-light' : status.background}
            color={locked ? 'secondary' : status.color}
            variant='soft'
            rounded='full'
            size='xs'
            weight='semibold'
          />
          <span>{units} {units === 1 ? 'und.' : 'unds.'}</span>
        </span>
        <span className={styles.rowTotal}>{money(order.total)}</span>
      </span>
    </button>
  )
}
