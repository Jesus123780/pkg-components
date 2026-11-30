'use client'

import React, { useEffect, useMemo, useState } from 'react'

import { getGlobalStyle, numberFormat } from '../../../utils'
import { Icon } from '../../atoms/Icon'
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
  optionals?: unknown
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
  /** Opens the POS to build an order for this tab (products, extras, optionals, notes). */
  onAddProducts: () => void
  onRequestBill: () => void
  onReopen: () => void
  /** Opens the POS with the tab loaded to charge it. */
  onCharge: () => void
  onTransfer: (toTableId: string) => void
  onCancel: (reason: string) => void
  onVoidItem: (itemId: string, reason: string) => void
  onUpdateGuests: (guests: number) => void
  /** Thermal printing: pre-bill of the whole tab and kitchen order of one order. */
  onPrintBill?: () => void
  onPrintOrder?: (orderNumber: number) => void
  /** Brings the tab to current catalog prices (supervisor; shown only with can.approve). */
  onReprice?: () => void
  /** Recent closed/cancelled tabs of this table (shown when it has no active tab). */
  history?: Array<{ sessionId: string, status: string, openedAt: string, closedAt?: string | null, settledTotal?: string | null, saleReference?: string | null, cancelReason?: string | null }>
  /** Link to a sale detail (e.g. `/orders/REF`). */
  saleHref?: (saleReference: string) => string
  children?: React.ReactNode
}

type Confirm = { kind: 'cancel' } | { kind: 'transfer' } | { kind: 'void', itemId: string } | null

const timeOf = (iso: string): string => {
  const date = new Date(iso)

  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
}

/** Selected optionals as "Group: option, option" (same fields the receipt prints). */
const optionalsText = (optionals: unknown): string[] => {
  if (!Array.isArray(optionals)) { return [] }

  return optionals.flatMap(group => {
    const record = group as { OptionalProName?: string, ExtProductFoodsSubOptionalAll?: Array<{ OptionalSubProName?: string }> }
    const names = (record.ExtProductFoodsSubOptionalAll ?? []).map(sub => sub.OptionalSubProName).filter((name): name is string => typeof name === 'string' && name !== '')
    if (names.length === 0) { return [] }

    return [`${record.OptionalProName ?? 'Opciones'}: ${names.join(', ')}`]
  })
}

const money = (value: string): string => String(numberFormat(Number(value)))

/**
 * Side panel of a table (built on the shared LateralModal): open a tab, see its
 * orders with extras/optionals/notes and its balance, print, charge and manage it.
 * Presentation only; destructive actions ask for an inline confirmation.
 */
export const TableSessionPanel: React.FC<TableSessionPanelProps> = ({
  open, onClose, table, session, freeTables, can, pending = {}, onOpenSession, onAddProducts, onRequestBill, onReopen,
  onCharge, onTransfer, onCancel, onVoidItem, onUpdateGuests, onPrintBill, onPrintOrder, onReprice, history = [], saleHref, children
}) => {
  const [guests, setGuests] = useState(2)
  const [note, setNote] = useState('')
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [reason, setReason] = useState('')
  const [target, setTarget] = useState('')
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setConfirm(null)
    setReason('')
    setTarget('')
    setGuests(Math.min(Math.max(table?.seats ?? 2, 1), 2))
    setNote('')
  }, [table?.tableId, table?.seats, session?.sessionId])

  useEffect(() => {
    if (!open) { return }
    const timer = setInterval(() => setNow(Date.now()), 30_000)

    return () => clearInterval(timer)
  }, [open])

  const orders = useMemo(() => {
    const groups = new Map<number, SessionItemView[]>()
    for (const item of session?.items ?? []) { groups.set(item.orderNumber, [...(groups.get(item.orderNumber) ?? []), item]) }

    return Array.from(groups.entries()).sort(([a], [b]) => b - a)
  }, [session?.items])

  const busy = Object.values(pending).some(value => value === true)
  const active = session !== null && (session.status === 'OPEN' || session.status === 'PAYMENT_PENDING')
  const hasConsumption = (session?.itemCount ?? 0) > 0
  const meta = table !== null ? STATUS_META[table.status] : null
  const guestsNow = session?.guests ?? 0

  return (
    <LateralModal
      open={open}
      handleClose={onClose}
      direction='right'
      duration={300}
      ariaLabel={table !== null ? `Cuenta de ${table.tableName}` : 'Cuenta de mesa'}
      // Same placement as the other side panels (order detail): full height over the app.
      style={{
        zIndex: getGlobalStyle('--z-index-modal'),
        top: 0,
        right: 0,
        width: 'min(100vw, 460px)',
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {table !== null && (
        <div className={styles.panel}>
          <header className={styles.header}>
            <div className={styles.heading}>
              <h2 className={styles.title}>{table.tableName}</h2>
              <p className={styles.subtitle}>
                {table.section ?? 'Sin sección'}{table.seats !== null && table.seats !== undefined ? ` · ${table.seats} puestos` : ''}
              </p>
            </div>
            {meta !== null && (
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
                <form className={styles.card} onSubmit={event => { event.preventDefault(); onOpenSession({ guests, note }) }}>
                  <div className={styles.field}>
                    <span className={styles.label} id='table-open-guests'>Comensales</span>
                    <div className={styles.stepper} role='group' aria-labelledby='table-open-guests'>
                      <button type='button' aria-label='Menos comensales' onClick={() => setGuests(value => Math.max(value - 1, 1))} disabled={guests <= 1}>−</button>
                      <output aria-live='polite'>{guests}</output>
                      <button type='button' aria-label='Más comensales' onClick={() => setGuests(value => Math.min(value + 1, 99))}>+</button>
                    </div>
                  </div>
                  <label className={styles.field}>
                    <span className={styles.label}>Nota (opcional)</span>
                    <input className={styles.input} maxLength={500} value={note} onChange={event => setNote(event.target.value)} placeholder='Ej. cumpleaños, alergias…' />
                  </label>
                  <button type='submit' className={styles.primary} disabled={busy}>
                    {pending.open === true ? 'Abriendo…' : 'Abrir cuenta'}
                  </button>
                </form>
                )
              : <p className={styles.notice}>No tienes permiso para abrir cuentas de mesa.</p>
          )}

          {!active && history.length > 0 && (
            <section className={styles.card} aria-label='Cuentas recientes de la mesa'>
              <h3 className={styles.sectionTitle}>Cuentas recientes</h3>
              <ul className={styles.historyList}>
                {history.map(entry => (
                  <li key={entry.sessionId} className={styles.historyRow}>
                    <span>{new Date(entry.openedAt).toLocaleDateString('es-CO')} · {timeOf(entry.openedAt)}</span>
                    {entry.status === 'CLOSED'
                      ? (
                        <span className={styles.historyValue}>
                          {(entry.saleReference ?? '') !== '' && saleHref !== undefined
                            ? <a href={saleHref(entry.saleReference ?? '')}>#{entry.saleReference}</a>
                            : 'Cobrada'}
                          <strong>{money(entry.settledTotal ?? '0')}</strong>
                        </span>
                        )
                      : <span className={styles.historyValue}>Cancelada</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {active && session !== null && (
            <>
              <dl className={styles.totals}>
                <div><dt>Consumido</dt><dd>{money(session.consumedTotal)}</dd></div>
                <div><dt>Pagado</dt><dd>{money(session.paidTotal)}</dd></div>
                <div className={styles.pendingTotal}><dt>Pendiente</dt><dd>{money(session.pendingTotal)}</dd></div>
              </dl>

              <div className={styles.facts}>
                <span className={styles.fact}>
                  <Icon icon='time' size={14} style={{ cursor: 'inherit' }} />
                  {elapsedLabel(session.openedAt, now)} · {timeOf(session.openedAt)}
                </span>
                <span className={styles.fact}>
                  <Icon icon='IconUser' size={14} style={{ cursor: 'inherit' }} />
                  {can.update
                    ? (
                      <span className={styles.stepperSmall} role='group' aria-label='Comensales'>
                        <button type='button' aria-label='Menos comensales' disabled={busy || guestsNow <= 1} onClick={() => onUpdateGuests(Math.max(guestsNow - 1, 1))}>−</button>
                        <output>{guestsNow}</output>
                        <button type='button' aria-label='Más comensales' disabled={busy} onClick={() => onUpdateGuests(Math.min(guestsNow + 1, 99))}>+</button>
                      </span>
                      )
                    : `${guestsNow} comensales`}
                </span>
              </div>
              {(session.note ?? '') !== '' && <p className={styles.note}>{session.note}</p>}

              {children}

              <div className={styles.actions}>
                {can.update && (
                  <button type='button' className={styles.primary} onClick={onAddProducts} disabled={busy}>
                    <Icon icon='IconPlus' size={16} color='currentColor' style={{ cursor: 'inherit' }} /> Agregar productos
                  </button>
                )}
                {can.update && session.status === 'OPEN' && (
                  <button type='button' className={styles.secondary} onClick={onRequestBill} disabled={busy || !hasConsumption}>
                    {pending.requestBill === true ? 'Solicitando…' : 'Pedir cuenta'}
                  </button>
                )}
                {can.update && session.status === 'PAYMENT_PENDING' && (
                  <button type='button' className={styles.secondary} onClick={onReopen} disabled={busy}>Reabrir cuenta</button>
                )}
                {can.charge && (
                  <button type='button' className={styles.charge} onClick={onCharge} disabled={busy || !hasConsumption}>
                    Cobrar {money(session.pendingTotal)}
                  </button>
                )}
              </div>

              <div className={styles.tools} role='group' aria-label='Herramientas de la cuenta'>
                <button type='button' className={styles.tool} onClick={onPrintBill} disabled={busy || !hasConsumption || onPrintBill === undefined}>
                  <Icon icon='IconPrint' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                  {pending.printBill === true ? 'Imprimiendo…' : 'Precuenta'}
                </button>
                <button type='button' className={styles.tool} onClick={() => setConfirm({ kind: 'transfer' })} disabled={busy || !can.update || freeTables.length === 0}>
                  <Icon icon='IconArrowRight' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                  Trasladar
                </button>
                <button type='button' className={`${styles.tool} ${styles.toolDanger}`} onClick={() => { setConfirm({ kind: 'cancel' }); setReason('') }} disabled={busy || !(can.cancel || can.approve)}>
                  <Icon icon='IconCancel' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                  Cancelar
                </button>
              </div>

              {confirm?.kind === 'transfer' && (
                <form className={styles.confirm} onSubmit={event => { event.preventDefault(); if (target !== '') { onTransfer(target); setConfirm(null) } }}>
                  <select className={styles.input} value={target} onChange={event => setTarget(event.target.value)} aria-label='Mesa destino' required>
                    <option value=''>Mesa destino…</option>
                    {freeTables.map(free => <option key={free.tableId} value={free.tableId}>{free.tableName}</option>)}
                  </select>
                  <button type='submit' className={styles.secondary} disabled={target === '' || busy}>Trasladar</button>
                  <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                </form>
              )}

              {confirm?.kind === 'cancel' && (
                <form className={styles.confirm} onSubmit={event => { event.preventDefault(); onCancel(reason.trim()); setConfirm(null) }}>
                  <input className={styles.input} autoFocus maxLength={500} required={hasConsumption}
                    placeholder={hasConsumption ? 'Motivo (obligatorio, queda auditado)' : 'Motivo (opcional)'} value={reason} onChange={event => setReason(event.target.value)} />
                  <button type='submit' className={styles.danger} disabled={busy || (hasConsumption && (reason.trim() === '' || !can.approve))}>Cancelar cuenta</button>
                  <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                  {hasConsumption && !can.approve && <p className={styles.hint}>La cuenta tiene consumos: necesitas autorización para cancelarla.</p>}
                </form>
              )}

              <section aria-label='Pedidos de la cuenta' className={styles.orders}>
                {orders.length === 0 && (
                  <div className={styles.empty}>
                    <Icon icon='IconShopping' size={24} color='var(--color-icons-gray)' />
                    <p>Sin productos todavía. Agrega el primer pedido.</p>
                  </div>
                )}
                {orders.map(([orderNumber, items]) => (
                  <article key={orderNumber} className={styles.order}>
                    <header className={styles.orderHeader}>
                      <h3>Pedido #{orderNumber}</h3>
                      <span>{timeOf(items[0]?.addedAt ?? '')}</span>
                      {onPrintOrder !== undefined && (
                        <button type='button' className={styles.iconButton} aria-label={`Imprimir comanda del pedido ${orderNumber}`} title='Imprimir comanda'
                          disabled={busy || items.every(item => item.status === 'VOID')} onClick={() => onPrintOrder(orderNumber)}>
                          <Icon icon='IconPrint' size={16} style={{ cursor: 'inherit' }} />
                        </button>
                      )}
                    </header>
                    <ul className={styles.lines}>
                      {items.map(item => {
                        const details = [
                          ...item.extras.map(extra => `+ ${extra.quantity} ${extra.name}`),
                          ...optionalsText(item.optionals)
                        ]

                        return (
                          <li key={item.itemId} className={`${styles.line} ${item.status === 'VOID' ? styles.voided : ''}`}>
                            <span className={styles.qty}>{item.quantity}</span>
                            <span className={styles.lineBody}>
                              <span className={styles.lineName}>{item.productName}</span>
                              <span className={styles.lineUnit}>{item.quantity} × {money(item.unitPrice)}</span>
                              {details.map(detail => <span key={detail} className={styles.lineDetail}>{detail}</span>)}
                              {(item.comment ?? '') !== '' && <span className={styles.lineComment}>“{item.comment}”</span>}
                              {item.status === 'VOID' && <span className={styles.lineDetail}>Anulado{(item.voidReason ?? '') !== '' ? `: ${item.voidReason ?? ''}` : ''}</span>}
                            </span>
                            <span className={styles.lineTotal}>{money(item.lineTotal)}</span>
                            {can.approve && item.status === 'ACTIVE'
                              ? (
                                <button type='button' className={styles.iconButton} aria-label={`Anular ${item.productName}`} title='Anular' disabled={busy}
                                  onClick={() => { setConfirm({ kind: 'void', itemId: item.itemId }); setReason('') }}>
                                  <Icon icon='IconDelete' size={16} style={{ cursor: 'inherit' }} />
                                </button>
                                )
                              : <span aria-hidden='true' />}
                            {confirm?.kind === 'void' && confirm.itemId === item.itemId && (
                              <form className={`${styles.confirm} ${styles.lineConfirm}`} onSubmit={event => { event.preventDefault(); if (reason.trim() !== '') { onVoidItem(item.itemId, reason.trim()); setConfirm(null) } }}>
                                <input className={styles.input} autoFocus required maxLength={500} placeholder='Motivo de la anulación' value={reason} onChange={event => setReason(event.target.value)} />
                                <button type='submit' className={styles.danger} disabled={reason.trim() === '' || busy}>Anular</button>
                                <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                              </form>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </article>
                ))}
              </section>

              {can.approve && onReprice !== undefined && hasConsumption && (
                <button type='button' className={styles.ghost} disabled={busy} onClick={onReprice}>
                  {pending.reprice === true ? 'Actualizando precios…' : 'Actualizar precios al catálogo vigente'}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </LateralModal>
  )
}
