'use client'

import React, { useEffect, useId, useMemo, useRef, useState } from 'react'

import { getGlobalStyle, numberFormat } from '../../../utils'
import { Icon } from '../../atoms/Icon'
import { StatusTag } from '../../atoms/StatusTag'
import { EmptyData } from '../../molecules/EmptyData'
import { LateralModal } from '../../molecules/Side'
import { elapsedLabel, type FloorTableView, STATUS_META } from '../TableFloor/helpers'
import { chargeAmount, lineSearchText, type SessionProductView, type SessionTaxesView, sessionFinance } from './finance'
import { SessionLine } from './SessionLine'
import { SessionSummary } from './SessionSummary'
import styles from './styles.module.css'

export type { LineTaxView, SessionProductView, SessionTaxesView } from './finance'

export interface SessionItemView {
  itemId: string
  orderNumber: number
  pId?: string
  productName: string
  quantity: number
  unitPrice: string
  lineTotal: string
  extras: Array<{ exPid: string, name: string, quantity: number, unitPrice?: string | null }>
  optionals?: unknown
  comment?: string | null
  status: 'ACTIVE' | 'VOID'
  addedAt: string
  voidReason?: string | null
  /** Current catalog data of the product (image, codes, tags, discount, VAT). */
  product?: SessionProductView | null
  productCategory?: string | null
}

export interface SessionDetailView {
  sessionId: string
  status: 'OPEN' | 'PAYMENT_PENDING' | 'CLOSED' | 'CANCELLED' | 'MERGED'
  guests?: number | null
  note?: string | null
  version: number
  openedAt: string
  openedBy?: string | null
  /** Employee that handles the tab (user id); null/omitted on old tabs. */
  assignedTo?: string | null
  orderCount: number
  itemCount: number
  consumedTotal: string
  paidTotal: string
  pendingTotal: string
  items: SessionItemView[]
}

/**
 * What an action handler may return. A promise lets the panel keep its confirmation open until the
 * result is known: it closes on success and stays (with the user's selection) when it resolves false.
 * Any other value (e.g. a handler that returns nothing) closes it at once, as before.
 */
export type ActionResult = unknown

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
  onTransfer: (toTableId: string) => ActionResult
  onCancel: (reason: string) => ActionResult
  onVoidItem: (itemId: string, reason: string) => ActionResult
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
  /** Members who can take over the tab. With `onAssign` and `can.update`, shows "Asignar". */
  assignees?: Array<{ userId: string, name: string | null }>
  onAssign?: (userId: string) => ActionResult
  /**
   * Unificar mesas: tables that can join this tab (free, or with their own tab that gets merged).
   * With `onJoinTables` and `can.update`, shows "Unir mesas".
   */
  joinCandidates?: Array<{ tableId: string, tableName: string, occupied: boolean, pendingTotal?: string | null }>
  onJoinTables?: (tableIds: string[]) => ActionResult
  /** Tables served by this tab, own table first. More than one shows the group (joined ones can be separated). */
  groupTables?: Array<{ tableId: string, tableName: string }>
  onUnlinkTable?: (tableId: string) => ActionResult
  /** Separar: tables outside this tab where lines can go (a free one opens a new tab). Defaults to `joinCandidates`. */
  moveTargets?: Array<{ tableId: string, tableName: string, occupied: boolean, linkedTo?: { tableId: string, tableName: string } | null }>
  onMoveItems?: (itemIds: string[], toTableId: string) => ActionResult
  /** Link to a product in the catalog ("Ver producto" on each line). */
  productHref?: (pId: string) => string
  /** Taxes resolved by the engine (same rule as the POS). Omitted = no tax info shown. */
  taxes?: SessionTaxesView | null
  children?: React.ReactNode
}

type Confirm = { kind: 'cancel' } | { kind: 'transfer' } | { kind: 'assign' } | { kind: 'join' } | { kind: 'move' } | { kind: 'void', itemId: string } | null

/** Adds or removes an id from a selection list. */
const toggleId = (list: string[], id: string): string[] => (list.includes(id) ? list.filter(value => value !== id) : [...list, id])

const timeOf = (iso: string): string => {
  const date = new Date(iso)

  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Selected optionals as "Group: option, option" (same fields the receipt prints).
 * Shared with the POS waitlist so both show an order line the same way.
 * @param optionals Optional groups of a line (unchecked options are ignored).
 * @returns One text per group with selected options.
 */
export const optionalsText = (optionals: unknown): string[] => {
  if (!Array.isArray(optionals)) { return [] }

  return optionals.flatMap(group => {
    const record = group as { OptionalProName?: string, ExtProductFoodsSubOptionalAll?: Array<{ OptionalSubProName?: string, check?: boolean }> }
    const names = (record.ExtProductFoodsSubOptionalAll ?? [])
      .filter(sub => sub?.check !== false)
      .map(sub => sub.OptionalSubProName)
      .filter((name): name is string => typeof name === 'string' && name !== '')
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
  onCharge, onTransfer, onCancel, onVoidItem, onUpdateGuests, onPrintBill, onPrintOrder, onReprice, history = [], saleHref, assignees = [], onAssign,
  joinCandidates = [], onJoinTables, groupTables = [], onUnlinkTable, moveTargets, onMoveItems, productHref, taxes, children
}) => {
  const [lineQuery, setLineQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const [guests, setGuests] = useState(2)
  const [note, setNote] = useState('')
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [reason, setReason] = useState('')
  const [target, setTarget] = useState('')
  const [assignee, setAssignee] = useState('')
  const [joinSelection, setJoinSelection] = useState<string[]>([])
  // `occupied` of each table when it was ticked: a change before confirming must be reviewed.
  const [joinSnapshot, setJoinSnapshot] = useState<Record<string, boolean>>({})
  const [moveSelection, setMoveSelection] = useState<string[]>([])
  const [moveTarget, setMoveTarget] = useState('')
  const [moveTargetOccupied, setMoveTargetOccupied] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const joinHintId = useId()
  const moveHintId = useId()
  // Focus lands here after removing a table from the group (its "×" disappears with it).
  const toolsRef = useRef<HTMLDivElement>(null)
  // Closes a confirmation only once its action succeeded: on failure the user keeps the selection.
  const closeOnSuccess = (result: ActionResult): void => {
    if (result instanceof Promise) {
      // A rejected action keeps the form open too (its hook already told the user why).
      void result.then((ok: unknown) => { if (ok !== false) { setConfirm(null) } }, () => undefined)
      return
    }
    setConfirm(null)
  }

  useEffect(() => {
    setConfirm(null)
    setReason('')
    setTarget('')
    setAssignee('')
    setJoinSelection([])
    setJoinSnapshot({})
    setMoveSelection([])
    setMoveTarget('')
    setGuests(Math.min(Math.max(table?.seats ?? 2, 1), 2))
    setNote('')
    setLineQuery('')
  }, [table?.tableId, table?.seats, session?.sessionId])

  useEffect(() => {
    if (!open) { return }
    const timer = setInterval(() => setNow(Date.now()), 30_000)

    return () => clearInterval(timer)
  }, [open])

  const normalizedQuery = lineQuery.trim().toLocaleLowerCase('es')
  const orders = useMemo(() => {
    const groups = new Map<number, SessionItemView[]>()
    for (const item of session?.items ?? []) {
      if (normalizedQuery !== '' && !lineSearchText(item).includes(normalizedQuery)) { continue }
      groups.set(item.orderNumber, [...(groups.get(item.orderNumber) ?? []), item])
    }

    return Array.from(groups.entries()).sort(([a], [b]) => b - a)
  }, [session?.items, normalizedQuery])
  const finance = useMemo(() => sessionFinance(session?.items ?? []), [session?.items])

  const busy = Object.values(pending).some(value => value === true)
  const handlerId = session?.assignedTo ?? session?.openedBy ?? null
  const assigneeName = (userId: string): string => assignees.find(member => member.userId === userId)?.name ?? 'Otro empleado'
  const canAssign = can.update && onAssign !== undefined && assignees.some(member => member.userId !== handlerId)
  const active = session !== null && (session.status === 'OPEN' || session.status === 'PAYMENT_PENDING')
  const hasConsumption = (session?.itemCount ?? 0) > 0
  const canJoin = can.update && onJoinTables !== undefined
  const targets: NonNullable<TableSessionPanelProps['moveTargets']> = moveTargets ?? joinCandidates
  const canMove = can.update && onMoveItems !== undefined
  const activeItems = (session?.items ?? []).filter(item => item.status === 'ACTIVE')
  // What joining the selected tables will do, said before confirming.
  const joining = joinSelection.flatMap(tableId => joinCandidates.filter(candidate => candidate.tableId === tableId))
  const merging = joining.filter(candidate => candidate.occupied)
  const joinChanged = joining.filter(candidate => joinSnapshot[candidate.tableId] !== candidate.occupied)
  // Only what is still offered is sent: a table that left the list or a voided line is dropped.
  const moveTargetEntry = targets.find(entry => entry.tableId === moveTarget)
  const moveTargetChanged = moveTargetEntry !== undefined && moveTargetEntry.occupied !== moveTargetOccupied
  const moving = activeItems.filter(item => moveSelection.includes(item.itemId)).map(item => item.itemId)
  const transferTarget = freeTables.some(free => free.tableId === target) ? target : ''
  const assigneeTarget = assignees.some(member => member.userId === assignee && member.userId !== handlerId) ? assignee : ''
  const mergingTotal = merging.reduce((sum, candidate) => sum + Number(candidate.pendingTotal ?? 0), 0)
  const joinHint = merging.length > 0
    ? `Se ${merging.length === 1 ? 'une 1 cuenta' : `unen ${merging.length} cuentas`} por ${money(String(mergingTotal))}: sus productos y reservas pasan a esta cuenta y se cobra todo junto.${session?.status === 'PAYMENT_PENDING' ? ' La precuenta impresa deja de ser válida.' : ''}`
    : 'Las mesas libres quedan ocupadas por esta cuenta hasta cobrarla o cancelarla.'
  const meta = table !== null ? STATUS_META[table.status] : null
  const guestsNow = session?.guests ?? 0
  const lineCount = session?.items.length ?? 0

  // Plain-text account: to paste in a chat, a note or a support ticket.
  const copyText = useMemo(() => {
    if (session === null || table === null) { return '' }
    const lines = session.items.filter(item => item.status === 'ACTIVE').map(item => {
      const extras = item.extras.map(extra => `  + ${extra.quantity} ${extra.name}`)
      const options = optionalsText(item.optionals).map(text => `  ${text}`)
      const note = (item.comment ?? '') !== '' ? [`  “${item.comment ?? ''}”`] : []
      return [`${item.quantity} × ${item.productName} — ${money(item.lineTotal)}`, ...extras, ...options, ...note].join('\n')
    })
    return [
      guestsNow > 0 ? `${table.tableName} · ${guestsNow} ${guestsNow === 1 ? 'comensal' : 'comensales'}` : table.tableName,
      ...lines,
      `Consumido: ${money(session.consumedTotal)}`,
      `Pagado: ${money(session.paidTotal)}`,
      `Por cobrar: ${money(session.pendingTotal)}`
    ].join('\n')
  }, [session, table, guestsNow])

  // Keyboard shortcuts of the tab (ignored while typing or with a confirmation open).
  // The search stays while a filter is applied, so it can always be cleared.
  const searchVisible = lineCount > 3 || lineQuery !== ''
  // Which shortcuts work now: the same rules drive the keys and the legend.
  const allowed = {
    a: active && can.update,
    c: active && can.charge && hasConsumption,
    p: active && onPrintBill !== undefined && hasConsumption,
    b: active && can.update && session?.status === 'OPEN' && hasConsumption,
    t: active && can.update && freeTables.length > 0,
    u: active && canJoin && joinCandidates.length > 0,
    m: active && canMove && activeItems.length > 0 && targets.length > 0,
    '/': active && searchVisible
  }
  const shortcutRef = useRef<(key: string) => boolean>(() => false)
  shortcutRef.current = (key: string): boolean => {
    if (!active || session === null || busy || confirm !== null) { return false }
    switch (key) {
      case 'a': if (allowed.a) { onAddProducts(); return true } return false
      case 'c': if (allowed.c) { onCharge(); return true } return false
      case 'p': if (allowed.p) { onPrintBill?.(); return true } return false
      case 'b': if (allowed.b) { onRequestBill(); return true } return false
      case 't': if (allowed.t) { setConfirm({ kind: 'transfer' }); return true } return false
      case 'u': if (allowed.u) { setConfirm({ kind: 'join' }); setJoinSelection([]); setJoinSnapshot({}); return true } return false
      case 'm': if (allowed.m) { setConfirm({ kind: 'move' }); setMoveSelection([]); setMoveTarget(''); return true } return false
      case '/': searchRef.current?.focus(); return searchRef.current !== null
      default: return false
    }
  }
  const shortcutLabels: Array<[keyof typeof allowed, string]> = [['a', 'agregar'], ['c', 'cobrar'], ['p', 'precuenta'], ['b', 'pedir cuenta'], ['t', 'trasladar'], ['u', 'unir'], ['m', 'mover'], ['/', 'buscar']]
  const legend = shortcutLabels.filter(([key]) => allowed[key])
  useEffect(() => {
    if (!open) { return }
    const onKey = (event: KeyboardEvent): void => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || event.repeat || event.isComposing) { return }
      const element = event.target as HTMLElement | null
      if (element !== null && (element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName))) { return }
      if (shortcutRef.current(event.key.toLowerCase())) { event.preventDefault() }
    }
    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [open])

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
              <StatusTag className={styles.status} label={meta.label} size='sm' tone={meta.tone} />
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
                      : <span className={styles.historyValue}>{entry.status === 'MERGED' ? 'Unida a otra cuenta' : 'Cancelada'}</span>}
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
              {handlerId !== null && (
                <p className={styles.fact} aria-label='Responsable de la cuenta'>
                  <Icon icon='IconUser' size={14} style={{ cursor: 'inherit' }} />
                  Atiende: {assigneeName(handlerId)}
                </p>
              )}
              {(session.note ?? '') !== '' && <p className={styles.note}>{session.note}</p>}
              {groupTables.length > 1 && (
                <div className={styles.group} role='group' aria-label='Mesas unificadas'>
                  <span className={styles.groupLabel}>Mesas:</span>
                  {groupTables.map((entry, index) => (
                    <span key={entry.tableId} className={styles.groupChip}>
                      {entry.tableName}
                      {index > 0 && can.update && onUnlinkTable !== undefined && (
                        <button type='button' className={styles.groupRemove} aria-label={`Quitar ${entry.tableName} del grupo`} title='Quitar del grupo'
                          disabled={busy} onClick={() => { void onUnlinkTable(entry.tableId); toolsRef.current?.focus() }}>
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}

              {children}

              <div className={styles.actions}>
                {can.update && (
                  <button type='button' className={styles.primary} onClick={onAddProducts} disabled={busy} aria-keyshortcuts='A' title='Atajo: A'>
                    <Icon icon='IconPlus' size={16} color='currentColor' style={{ cursor: 'inherit' }} /> Agregar productos <kbd aria-hidden='true' className={styles.kbd}>A</kbd>
                  </button>
                )}
                {can.update && session.status === 'OPEN' && hasConsumption && (
                  <button type='button' className={styles.secondary} onClick={onRequestBill} disabled={busy} aria-keyshortcuts='B' title='Atajo: B'>
                    {pending.requestBill === true ? 'Solicitando…' : 'Pedir cuenta'} <kbd aria-hidden='true' className={styles.kbd}>B</kbd>
                  </button>
                )}
                {can.update && session.status === 'PAYMENT_PENDING' && (
                  <button type='button' className={styles.secondary} onClick={onReopen} disabled={busy}>Reabrir cuenta</button>
                )}
                {can.charge && hasConsumption && (
                  <button type='button' className={styles.charge} onClick={onCharge} disabled={busy} aria-keyshortcuts='C' title='Atajo: C'>
                    Cobrar {money(String(chargeAmount(session.pendingTotal, taxes)))} <kbd aria-hidden='true' className={styles.kbd}>C</kbd>
                  </button>
                )}
              </div>

              <div className={styles.tools} role='group' aria-label='Herramientas de la cuenta' ref={toolsRef} tabIndex={-1}>
                <button type='button' className={styles.tool} onClick={onPrintBill} disabled={busy || !hasConsumption || onPrintBill === undefined} aria-keyshortcuts='P' title='Atajo: P'>
                  <Icon icon='IconPrint' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                  {pending.printBill === true ? 'Imprimiendo…' : 'Precuenta'}
                </button>
                <button type='button' className={styles.tool} onClick={() => setConfirm({ kind: 'transfer' })} disabled={busy || !can.update || freeTables.length === 0} aria-keyshortcuts='T' title='Atajo: T'>
                  <Icon icon='IconArrowRight' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                  Trasladar
                </button>
                {canJoin && (
                  <button type='button' className={styles.tool} onClick={() => { setConfirm({ kind: 'join' }); setJoinSelection([]); setJoinSnapshot({}) }} disabled={busy || joinCandidates.length === 0} aria-keyshortcuts='U' title='Atajo: U'>
                    <Icon icon='IconChair' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                    {pending.join === true ? 'Uniendo…' : 'Unir mesas'}
                  </button>
                )}
                {canMove && (
                  <button type='button' className={styles.tool} onClick={() => { setConfirm({ kind: 'move' }); setMoveSelection([]); setMoveTarget('') }}
                    disabled={busy || activeItems.length === 0 || targets.length === 0} aria-keyshortcuts='M' title='Atajo: M'>
                    <Icon icon='IconArrowRight' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                    {pending.moveItems === true ? 'Moviendo…' : 'Mover productos'}
                  </button>
                )}
                {canAssign && (
                  <button type='button' className={styles.tool} onClick={() => { setConfirm({ kind: 'assign' }); setAssignee('') }} disabled={busy}>
                    <Icon icon='IconUser' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                    {pending.assign === true ? 'Asignando…' : 'Asignar'}
                  </button>
                )}
                <button type='button' className={`${styles.tool} ${styles.toolDanger}`} onClick={() => { setConfirm({ kind: 'cancel' }); setReason('') }} disabled={busy || !(can.cancel || can.approve)}>
                  <Icon icon='IconCancel' size={18} color='currentColor' style={{ cursor: 'inherit' }} />
                  Cancelar
                </button>
              </div>

              {confirm?.kind === 'transfer' && (
                <form className={styles.confirm} onSubmit={event => { event.preventDefault(); if (transferTarget !== '') { closeOnSuccess(onTransfer(transferTarget)) } }}>
                  <select className={styles.input} value={transferTarget} onChange={event => setTarget(event.target.value)} aria-label='Mesa destino' required>
                    <option value=''>Mesa destino…</option>
                    {freeTables.map(free => <option key={free.tableId} value={free.tableId}>{free.tableName}</option>)}
                  </select>
                  <button type='submit' className={styles.secondary} disabled={transferTarget === '' || busy}>Trasladar</button>
                  <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                </form>
              )}

              {confirm?.kind === 'join' && canJoin && (
                <form className={styles.confirm} onSubmit={event => { event.preventDefault(); if (joining.length > 0 && joinChanged.length === 0) { closeOnSuccess(onJoinTables?.(joining.map(candidate => candidate.tableId))) } }}>
                  <fieldset className={styles.pickList}>
                    <legend className={styles.pickLegend}>Mesas a unir a esta cuenta</legend>
                    {joinCandidates.map((candidate, index) => (
                      <label key={candidate.tableId} className={styles.pick}>
                        <input type='checkbox' autoFocus={index === 0} checked={joinSelection.includes(candidate.tableId)} onChange={() => { setJoinSelection(list => toggleId(list, candidate.tableId)); setJoinSnapshot(map => ({ ...map, [candidate.tableId]: candidate.occupied })) }} />
                        <span>{candidate.tableName}</span>
                        <span className={styles.pickMeta}>{candidate.occupied ? `Con cuenta · ${money(candidate.pendingTotal ?? '0')}` : 'Libre'}</span>
                      </label>
                    ))}
                  </fieldset>
                  <button type='submit' className={styles.secondary} aria-describedby={joinHintId} disabled={busy || joining.length === 0 || joinChanged.length > 0}>Unificar</button>
                  <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                  {joinChanged.map(candidate => <p key={candidate.tableId} className={styles.notice} role='alert'>La {candidate.tableName} cambió de estado; revisa la selección.</p>)}
                  <p className={styles.hint} id={joinHintId} aria-live='polite'>{joinHint}</p>
                </form>
              )}

              {confirm?.kind === 'move' && canMove && (
                <form className={styles.confirm} onSubmit={event => {
                  event.preventDefault()
                  if (moving.length > 0 && moveTargetEntry !== undefined && !moveTargetChanged) { closeOnSuccess(onMoveItems?.(moving, moveTargetEntry.tableId)) }
                }}>
                  <fieldset className={styles.pickList}>
                    <legend className={styles.pickLegend}>Productos a mover</legend>
                    {activeItems.map((item, index) => (
                      <label key={item.itemId} className={styles.pick}>
                        <input type='checkbox' autoFocus={index === 0} checked={moveSelection.includes(item.itemId)} onChange={() => setMoveSelection(list => toggleId(list, item.itemId))} />
                        <span>{item.quantity} × {item.productName}</span>
                        <span className={styles.pickMeta}>{money(item.lineTotal)}</span>
                      </label>
                    ))}
                  </fieldset>
                  <select className={styles.input} value={moveTargetEntry !== undefined && !moveTargetChanged ? moveTargetEntry.tableId : ''} aria-label='Mesa destino de los productos' required
                    onChange={event => { setMoveTarget(event.target.value); setMoveTargetOccupied(targets.find(entry => entry.tableId === event.target.value)?.occupied ?? false) }}>
                    <option value=''>Mesa destino…</option>
                    {targets.map(entry => (
                      <option key={entry.tableId} value={entry.tableId}>
                        {entry.linkedTo != null ? `${entry.tableName} → cuenta de ${entry.linkedTo.tableName}` : `${entry.tableName} (${entry.occupied ? 'con cuenta' : 'libre'})`}
                      </option>
                    ))}
                  </select>
                  <button type='submit' className={styles.secondary} aria-describedby={moveHintId} disabled={busy || moving.length === 0 || moveTargetEntry === undefined || moveTargetChanged}>Mover</button>
                  {moveTargetChanged && moveTargetEntry !== undefined && <p className={styles.notice} role='alert'>La {moveTargetEntry.tableName} cambió de estado; revisa la selección.</p>}
                  <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                  <p className={styles.hint} id={moveHintId}>Si la mesa está libre se abre una cuenta nueva con estos productos. Sus reservas de stock se mueven con ellos.</p>
                </form>
              )}

              {confirm?.kind === 'assign' && canAssign && (
                <form className={styles.confirm} onSubmit={event => { event.preventDefault(); if (assigneeTarget !== '') { closeOnSuccess(onAssign?.(assigneeTarget)) } }}>
                  <select className={styles.input} value={assigneeTarget} onChange={event => setAssignee(event.target.value)} aria-label='Nuevo responsable' required>
                    <option value=''>Nuevo responsable…</option>
                    {assignees.filter(member => member.userId !== handlerId).map(member => (
                      <option key={member.userId} value={member.userId}>{member.name ?? 'Sin nombre'}</option>
                    ))}
                  </select>
                  <button type='submit' className={styles.secondary} disabled={assigneeTarget === '' || busy}>Asignar</button>
                  <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                  <p className={styles.hint}>La cuenta y sus reservas pasan al nuevo responsable; deja de verla quien solo ve lo suyo.</p>
                </form>
              )}

              {confirm?.kind === 'cancel' && (
                <form className={styles.confirm} onSubmit={event => { event.preventDefault(); closeOnSuccess(onCancel(reason.trim())) }}>
                  <input className={styles.input} autoFocus maxLength={500} required={hasConsumption}
                    placeholder={hasConsumption ? 'Motivo (obligatorio, queda auditado)' : 'Motivo (opcional)'} value={reason} onChange={event => setReason(event.target.value)} />
                  <button type='submit' className={styles.danger} disabled={busy || (hasConsumption && (reason.trim() === '' || !can.approve))}>Cancelar cuenta</button>
                  <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                  {hasConsumption && !can.approve && <p className={styles.hint}>La cuenta tiene consumos: necesitas autorización para cancelarla.</p>}
                </form>
              )}

              {hasConsumption && (
                <SessionSummary
                  consumed={session.consumedTotal}
                  copyText={copyText}
                  finance={finance}
                  guests={session.guests}
                  paid={session.paidTotal}
                  pending={session.pendingTotal}
                  taxes={taxes}
                />
              )}

              <section aria-label='Pedidos de la cuenta' className={styles.orders}>
                {searchVisible && (
                  <label className={styles.lineSearch}>
                    <Icon icon='IconSearch' size={15} color='currentColor' style={{ cursor: 'inherit' }} />
                    <span className={styles.srOnly}>Buscar en la cuenta</span>
                    <input
                      ref={searchRef}
                      type='search'
                      value={lineQuery}
                      onChange={event => setLineQuery(event.target.value)}
                      onKeyDown={event => { if (event.key === 'Escape' && lineQuery !== '') { event.stopPropagation(); setLineQuery('') } }}
                      placeholder='Buscar producto, código, SKU o nota'
                      aria-keyshortcuts='/'
                    />
                    <kbd aria-hidden='true' className={styles.kbd}>/</kbd>
                  </label>
                )}
                {orders.length === 0 && normalizedQuery !== '' && (
                  <div className={styles.empty}>
                    <Icon icon='IconShopping' size={24} color='var(--color-icons-gray)' />
                    <p>Ningún producto coincide con la búsqueda.</p>
                  </div>
                )}
                {orders.length === 0 && normalizedQuery === '' && (
                  <div className={styles.emptyData} role='status'>
                    <EmptyData
                      variant='sleeping'
                      height={180}
                      width={180}
                      title='Sin productos todavía'
                      description='Agrega el primer pedido.'
                    />
                  </div>
                )}
                {orders.map(([orderNumber, items]) => {
                  // Total of the whole order (every active line), not only the lines matching the search.
                  const orderTotal = session.items.filter(item => item.orderNumber === orderNumber && item.status === 'ACTIVE').reduce((sum, item) => sum + Math.round(Number(item.lineTotal) * 100), 0) / 100

                  return (
                    <article key={orderNumber} className={styles.order}>
                      <header className={styles.orderHeader}>
                        <h3>Pedido #{orderNumber}</h3>
                        <span>{timeOf(items[0]?.addedAt ?? '')} · {money(String(orderTotal))}</span>
                        {onPrintOrder !== undefined && (
                          <button type='button' className={styles.iconButton} aria-label={`Imprimir comanda del pedido ${orderNumber}`} title='Imprimir comanda'
                            disabled={busy || items.every(item => item.status === 'VOID')} onClick={() => onPrintOrder(orderNumber)}>
                            <Icon icon='IconPrint' size={16} style={{ cursor: 'inherit' }} />
                          </button>
                        )}
                      </header>
                      <ul className={styles.lines}>
                        {items.map(item => (
                          <SessionLine
                            key={item.itemId}
                            busy={busy}
                            catalogAvailable={finance.catalogAvailable}
                            item={item}
                            optionals={optionalsText(item.optionals)}
                            productHref={productHref}
                            tax={taxes?.lines[item.itemId]}
                            onVoid={can.approve && item.status === 'ACTIVE' ? () => { setConfirm({ kind: 'void', itemId: item.itemId }); setReason('') } : undefined}
                          >
                            {confirm?.kind === 'void' && confirm.itemId === item.itemId && (
                              <form className={`${styles.confirm} ${styles.lineConfirm}`} onSubmit={event => { event.preventDefault(); if (reason.trim() !== '') { closeOnSuccess(onVoidItem(item.itemId, reason.trim())) } }}>
                                <input className={styles.input} autoFocus required maxLength={500} placeholder='Motivo de la anulación' value={reason} onChange={event => setReason(event.target.value)} />
                                <button type='submit' className={styles.danger} disabled={reason.trim() === '' || busy}>Anular</button>
                                <button type='button' className={styles.ghost} onClick={() => setConfirm(null)}>Volver</button>
                              </form>
                            )}
                          </SessionLine>
                        ))}
                      </ul>
                    </article>
                  )
                })}
              </section>

              {can.approve && onReprice !== undefined && hasConsumption && (
                <button type='button' className={styles.ghost} disabled={busy} onClick={onReprice}>
                  {pending.reprice === true ? 'Actualizando precios…' : 'Actualizar precios al catálogo vigente'}
                </button>
              )}

              {legend.length > 0 && (
                <p className={styles.shortcuts} aria-label='Atajos de teclado'>
                  Atajos:{legend.map(([key, label], index) => (
                    <React.Fragment key={key}>{index > 0 ? ' ·' : ''} <kbd className={styles.kbd}>{key.toUpperCase()}</kbd> {label}</React.Fragment>
                ))}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </LateralModal>
  )
}
