'use client'

import React, { useEffect, useMemo, useState } from 'react'

import { getGlobalStyle, numberFormat } from '../../../utils'
import { Icon } from '../../atoms/Icon'
import { QuantityButton } from '../../molecules/QuantityButton'
import { LateralModal } from '../../molecules/Side'
import { elapsedLabel, type FloorTableView, STATUS_META } from '../TableFloor/helpers'
import styles from './styles.module.css'

export interface SessionItemView {
  itemId: string
  orderNumber: number
  productName: string
  quantity: number
  unitPrice: string
  lineTotal: string
  extras: Array<{ exPid: string, name: string, quantity: number }>
  comment?: string | null
  status: 'ACTIVE' | 'VOID'
  addedAt: string
  voidReason?: string | null
}

export interface SessionDetailView {
  sessionId: string
  status: 'OPEN' | 'PAYMENT_PENDING' | 'CLOSED' | 'CANCELLED'
  guests?: number | null
  note?: string | null
  version: number
  openedAt: string
  openedBy?: string | null
  orderCount: number
  itemCount: number
  consumedTotal: string
  paidTotal: string
  pendingTotal: string
  items: SessionItemView[]
}

export interface TableSessionPanelProps {
  open: boolean
  onClose: () => void
  table: FloorTableView | null
  session: SessionDetailView | null
  /** Free, active tables (transfer targets). */
  freeTables: Array<{ tableId: string, tableName: string }>
  can: { open: boolean, update: boolean, cancel: boolean, approve: boolean, charge: boolean }
  pending?: Record<string, boolean | undefined>
  onOpenSession: (input: { guests: number, note: string }) => void
  onAddProducts: () => void
  onRequestBill: () => void
  onReopen: () => void
  onCharge: () => void
  onTransfer: (toTableId: string) => void
  onCancel: (reason: string) => void
  onVoidItem: (itemId: string, reason: string) => void
  onUpdateGuests: (guests: number) => void
  /** Optional content (e.g. the order composer) rendered above the account. */
  children?: React.ReactNode
  /** Recent closed/cancelled tabs of this table (shown when it has no active tab). */
  history?: Array<{ sessionId: string, status: string, openedAt: string, closedAt?: string | null, settledTotal?: string | null, saleReference?: string | null, cancelReason?: string | null }>
  /** Brings the tab to current catalog prices (supervisor; shown only with can.approve). */
  onReprice?: () => void
  /** Link to a sale detail (e.g. `/orders/REF`). */
  saleHref?: (saleReference: string) => string
}

type Confirm = { kind: 'cancel' } | { kind: 'transfer' } | { kind: 'void', itemId: string } | null

const timeOf = (iso: string): string => {
  const date = new Date(iso)

  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Side panel of a table: open a tab, see its orders and balance, and act on it.
 * Presentation only: every action is a callback; buttons are disabled while
 * their action is pending (no duplicate operations), destructive actions ask
 * for an inline confirmation with a reason.
 */
export const TableSessionPanel: React.FC<TableSessionPanelProps> = ({
  open, onClose, table, session, freeTables, can, pending = {}, onOpenSession, onAddProducts, onRequestBill, onReopen,
  onCharge, onTransfer, onCancel, onVoidItem, onUpdateGuests, children, history = [], saleHref, onReprice
}) => {
  const [guests, setGuests] = useState(2)
  const [note, setNote] = useState('')
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [reason, setReason] = useState('')
  const [target, setTarget] = useState('')
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => { setConfirm(null); setReason(''); setTarget(''); setGuests((table?.seats ?? 0) > 0 ? Math.min(table?.seats ?? 2, 2) : 2); setNote('') }, [table?.tableId, session?.sessionId])
  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [open])

  const orders = useMemo(() => {
    const groups = new Map<number, SessionItemView[]>()
    for (const item of session?.items ?? []) groups.set(item.orderNumber, [...(groups.get(item.orderNumber) ?? []), item])

    return Array.from(groups.entries()).sort(([a], [b]) => a - b)
  }, [session?.items])

  const busy = Object.values(pending).some(Boolean)
  const active = session != null && (session.status === 'OPEN' || session.status === 'PAYMENT_PENDING')
  const hasConsumption = (session?.itemCount ?? 0) > 0
  const meta = table != null ? STATUS_META[table.status] : null

  return (
    <LateralModal
      open={open}
      handleClose={onClose}
      direction='right'
      duration={300}
      ariaLabel={table != null ? `Cuenta de ${table.tableName}` : 'Cuenta de mesa'}
      // Same placement as the other side panels (order detail): full height over the app.
      style={{
        zIndex: getGlobalStyle('--z-index-modal'),
        top: 0,
        right: 0,
        width: 'min(100vw, 440px)',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {table != null && (
        <div className={styles.panel}>
          <header className={styles.header}>
            <div>
              <h2 className={styles.title}>{table.tableName}</h2>
              <p className={styles.subtitle}>
                {table.section ?? 'Sin sección'}{table.seats != null ? ` · ${table.seats} puestos` : ''}
              </p>
            </div>
            {meta != null && (
              <span className={`${styles.status} ${styles[`status_${table.status}`]}`}>
                <Icon icon={meta.icon} size={14} style={{ cursor: 'inherit' }} />
                {meta.label}
              </span>
            )}
            <button type='button' className={styles.close} onClick={onClose} aria-label='Cerrar panel'>
              <Icon icon='IconClose' size={18} style={{ cursor: 'inherit' }} />
            </button>
          </header>

          {table.status === 'INACTIVE' && <p className={styles.notice}>Esta mesa está desactivada. Actívala en la configuración de mesas para atenderla.</p>}

          {!active && table.status === 'AVAILABLE' && (
            can.open
              ? (
                <form className={styles.openForm} onSubmit={event => { event.preventDefault(); onOpenSession({ guests, note }) }}>
                  <label className={styles.label}>Comensales</label>
                  <QuantityButton
                    quantity={guests}
                    handleIncrement={() => setGuests(value => Math.min(value + 1, 99))}
                    handleDecrement={() => setGuests(value => Math.max(value - 1, 1))}
                  />
                  <label className={styles.label} htmlFor='table-open-note'>Nota (opcional)</label>
                  <input id='table-open-note' className={styles.input} maxLength={500} value={note} onChange={event => setNote(event.target.value)} placeholder='Ej. cumpleaños, alergias…' />
                  <button type='submit' className={styles.primary} disabled={busy}>
                    {pending.open === true ? 'Abriendo…' : 'Abrir cuenta'}
                  </button>
                </form>
                )
              : <p className={styles.notice}>No tienes permiso para abrir cuentas de mesa.</p>
          )}

          {!active && history.length > 0 && (
            <section className={styles.history} aria-label='Cuentas recientes de la mesa'>
              <h3 className={styles.orderTitle}>Cuentas recientes</h3>
              <ul className={styles.items}>
                {history.map(entry => (
                  <li key={entry.sessionId} className={styles.historyRow}>
                    <span>{new Date(entry.openedAt).toLocaleDateString('es-CO')} · {timeOf(entry.openedAt)}</span>
                    {entry.status === 'CLOSED'
                      ? (
                        <span>
                          {(entry.saleReference ?? '') !== '' && saleHref !== undefined
                            ? <a href={saleHref(entry.saleReference ?? '')}>#{entry.saleReference}</a>
                            : 'Cobrada'}
                          {' · '}{numberFormat(Number(entry.settledTotal ?? 0))}
                        </span>
                        )
                      : <span>Cancelada{(entry.cancelReason ?? '') !== '' ? `: ${entry.cancelReason ?? ''}` : ''}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {active && session != null && (
            <>
              <dl className={styles.totals}>
                <div><dt>Consumido</dt><dd>{numberFormat(Number(session.consumedTotal))}</dd></div>
                <div><dt>Pagado</dt><dd>{numberFormat(Number(session.paidTotal))}</dd></div>
                <div className={styles.pendingTotal}><dt>Pendiente</dt><dd>{numberFormat(Number(session.pendingTotal))}</dd></div>
              </dl>

              <div className={styles.facts}>
                <span><Icon icon='IconTime' size={14} style={{ cursor: 'inherit' }} /> {elapsedLabel(session.openedAt, now)} · desde {timeOf(session.openedAt)}</span>
                <span className={styles.guests}>
                  <Icon icon='IconUser' size={14} style={{ cursor: 'inherit' }} />
                  {can.update
                    ? (
                      <QuantityButton
                        quantity={session.guests ?? 0}
                        disabled={busy}
                        handleIncrement={() => onUpdateGuests(Math.min((session.guests ?? 0) + 1, 99))}
                        handleDecrement={() => onUpdateGuests(Math.max((session.guests ?? 1) - 1, 1))}
                      />
                      )
                    : `${session.guests ?? 0} comensales`}
                </span>
              </div>
              {(session.note ?? '') !== '' && <p className={styles.note}>{session.note}</p>}

              {children}

              <div className={styles.actions}>
                {can.update && <button type='button' className={styles.primary} onClick={onAddProducts} disabled={busy}>Agregar productos</button>}
                {can.update && session.status === 'OPEN' && (
                  <button type='button' className={styles.secondary} onClick={onRequestBill} disabled={busy || !hasConsumption}>
                    {pending.requestBill === true ? 'Solicitando…' : 'Pedir cuenta'}
                  </button>
                )}
                {can.update && session.status === 'PAYMENT_PENDING' && (
                  <button type='button' className={styles.secondary} onClick={onReopen} disabled={busy}>Reabrir</button>
                )}
                {can.charge && (
                  <button type='button' className={styles.charge} onClick={onCharge} disabled={busy || !hasConsumption}>
                    Cobrar {numberFormat(Number(session.pendingTotal))}
                  </button>
                )}
              </div>

              <section aria-label='Pedidos de la cuenta' className={styles.orders}>
                {orders.length === 0 && <p className={styles.empty}>Sin productos todavía. Agrega el primer pedido.</p>}
                {orders.map(([orderNumber, items]) => (
                  <div key={orderNumber} className={styles.order}>
                    <h3 className={styles.orderTitle}>
                      Pedido #{orderNumber}
                      <span>{timeOf(items[0]?.addedAt ?? '')}</span>
                    </h3>
                    <ul className={styles.items}>
                      {items.map(item => (
                        <li key={item.itemId} className={item.status === 'VOID' ? styles.voided : undefined}>
                          <div className={styles.itemMain}>
                            <span className={styles.qty}>{item.quantity}×</span>
                            <span className={styles.itemName}>
                              {item.productName}
                              {item.extras.length > 0 && <small>+ {item.extras.map(extra => `${extra.quantity} ${extra.name}`).join(', ')}</small>}
                              {(item.comment ?? '') !== '' && <small className={styles.comment}>“{item.comment}”</small>}
                              {item.status === 'VOID' && <small>Anulado{(item.voidReason ?? '') !== '' ? `: ${item.voidReason ?? ''}` : ''}</small>}
                            </span>
                            <span className={styles.lineTotal}>{numberFormat(Number(item.lineTotal))}</span>
                            {can.update && item.status === 'ACTIVE' && (
                              <button type='button' className={styles.iconButton} aria-label={`Anular ${item.productName}`} disabled={busy}
                                onClick={() => { setConfirm({ kind: 'void', itemId: item.itemId }); setReason('') }}>
                                <Icon icon='IconDelete' size={16} style={{ cursor: 'inherit' }} />
                              </button>
                            )}
                          </div>
                          {confirm?.kind === 'void' && confirm.itemId === item.itemId && (
                            <form className={styles.confirm} onSubmit={event => { event.preventDefault(); if (reason.trim() !== '') { onVoidItem(item.itemId, reason.trim()); setConfirm(null) } }}>
                              <input className={styles.input} autoFocus required maxLength={500} placeholder='Motivo de la anulación' value={reason} onChange={event => setReason(event.target.value)} />
                              <button type='submit' className={styles.danger} disabled={reason.trim() === '' || busy}>Anular</button>
                              <button type='button' className={styles.link} onClick={() => setConfirm(null)}>Volver</button>
                            </form>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>

              <footer className={styles.more}>
                {can.approve && onReprice !== undefined && hasConsumption && (
                  <button type='button' className={styles.link} disabled={busy} onClick={onReprice}>
                    {pending.reprice === true ? 'Actualizando precios…' : 'Actualizar precios al catálogo vigente'}
                  </button>
                )}
                {can.update && (
                  confirm?.kind === 'transfer'
                    ? (
                      <form className={styles.confirm} onSubmit={event => { event.preventDefault(); if (target !== '') { onTransfer(target); setConfirm(null) } }}>
                        <select className={styles.input} value={target} onChange={event => setTarget(event.target.value)} aria-label='Mesa destino' required>
                          <option value=''>Mesa destino…</option>
                          {freeTables.map(free => <option key={free.tableId} value={free.tableId}>{free.tableName}</option>)}
                        </select>
                        <button type='submit' className={styles.secondary} disabled={target === '' || busy}>Trasladar</button>
                        <button type='button' className={styles.link} onClick={() => setConfirm(null)}>Volver</button>
                      </form>
                      )
                    : <button type='button' className={styles.link} disabled={busy || freeTables.length === 0} onClick={() => setConfirm({ kind: 'transfer' })}>Trasladar a otra mesa</button>
                )}
                {(can.cancel || can.approve) && (
                  confirm?.kind === 'cancel'
                    ? (
                      <form className={styles.confirm} onSubmit={event => { event.preventDefault(); onCancel(reason.trim()); setConfirm(null) }}>
                        <input className={styles.input} autoFocus maxLength={500} required={hasConsumption}
                          placeholder={hasConsumption ? 'Motivo (obligatorio, queda auditado)' : 'Motivo (opcional)'} value={reason} onChange={event => setReason(event.target.value)} />
                        <button type='submit' className={styles.danger} disabled={busy || (hasConsumption && (reason.trim() === '' || !can.approve))}>Cancelar cuenta</button>
                        <button type='button' className={styles.link} onClick={() => setConfirm(null)}>Volver</button>
                        {hasConsumption && !can.approve && <p className={styles.hint}>La cuenta tiene consumos: necesitas autorización para cancelarla.</p>}
                      </form>
                      )
                    : <button type='button' className={styles.linkDanger} disabled={busy} onClick={() => { setConfirm({ kind: 'cancel' }); setReason('') }}>Cancelar cuenta</button>
                )}
              </footer>
            </>
          )}
        </div>
      )}
    </LateralModal>
  )
}
