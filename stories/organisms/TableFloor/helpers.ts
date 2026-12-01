import { type StatusTone } from '../../atoms/StatusTag'

export type FloorStatus = 'AVAILABLE' | 'OCCUPIED' | 'PAYMENT_PENDING' | 'INACTIVE'

export interface FloorSessionView {
  sessionId: string
  status: 'OPEN' | 'PAYMENT_PENDING' | 'CLOSED' | 'CANCELLED' | 'MERGED'
  guests?: number | null
  openedAt: string
  openedBy?: string | null
  version: number
  orderCount: number
  itemCount: number
  consumedTotal: string
  paidTotal: string
  pendingTotal: string
}

export interface FloorTableView {
  tableId: string
  tableName: string
  seats?: number | null
  section?: string | null
  tableState: number
  status: FloorStatus
  session: FloorSessionView | null
  /** Occupied by a tab the viewer does not handle (OWN scope): no detail is sent. */
  restricted?: boolean
  /** Joined to another table's tab ("unificar mesas"): status and session are that tab's. */
  linkedTo?: { tableId: string, tableName: string } | null
}

/** Status label + StatusTag tone (icon + text): the state is never conveyed by color alone. */
export const STATUS_META: Record<FloorStatus, { label: string, tone: StatusTone, order: number }> = {
  AVAILABLE: { label: 'Disponible', tone: 'success', order: 2 },
  OCCUPIED: { label: 'Ocupada', tone: 'progress', order: 1 },
  PAYMENT_PENDING: { label: 'Por cobrar', tone: 'pending', order: 0 },
  INACTIVE: { label: 'Inactiva', tone: 'expired', order: 3 }
}

/** "Hace 5 min", "Hace 1 h 20 min", "Ahora". */
export function elapsedLabel (openedAt: string, now: number): string {
  const started = Date.parse(openedAt)
  if (!Number.isFinite(started)) return ''
  const minutes = Math.max(0, Math.floor((now - started) / 60_000))
  if (minutes < 1) return 'Ahora'
  if (minutes < 60) return `Hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  return rest === 0 ? `Hace ${hours} h` : `Hace ${hours} h ${rest} min`
}

const normalize = (value: string): string => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export interface FloorFilters { search: string, status: FloorStatus | 'ALL' }

/** Filters and groups tables by section (tables without section go to "Sin sección"). */
export function groupFloor (tables: readonly FloorTableView[], filters: FloorFilters): Array<{ section: string, tables: FloorTableView[] }> {
  const term = normalize(filters.search)
  const visible = tables.filter(table =>
    (filters.status === 'ALL' || table.status === filters.status) &&
    (term === '' || normalize(table.tableName).includes(term) || normalize(table.section ?? '').includes(term)))
  const groups = new Map<string, FloorTableView[]>()
  for (const table of visible) {
    const trimmed = table.section?.trim() ?? ''
    const section = trimmed !== '' ? trimmed : 'Sin sección'
    groups.set(section, [...(groups.get(section) ?? []), table])
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([section, list]) => ({
      section,
      tables: [...list].sort((a, b) => a.tableName.localeCompare(b.tableName, 'es', { numeric: true }))
    }))
}

export interface FloorSummary {
  total: number
  available: number
  occupied: number
  paymentPending: number
  inactive: number
  /** Tables that can be served (not INACTIVE): the occupancy base. */
  active: number
  occupancy: number
  guests: number
  /** Balance of the tabs waiting for payment (a joined table's tab counted once). */
  paymentPendingAmount: number
}

export function floorSummary (tables: readonly FloorTableView[]): FloorSummary {
  const count = (status: FloorStatus): number => tables.filter(table => table.status === status).length
  const active = tables.filter(table => table.status !== 'INACTIVE')

  return {
    total: tables.length,
    available: count('AVAILABLE'),
    occupied: count('OCCUPIED'),
    paymentPending: count('PAYMENT_PENDING'),
    inactive: count('INACTIVE'),
    active: active.length,
    occupancy: active.length === 0 ? 0 : Math.round(((count('OCCUPIED') + count('PAYMENT_PENDING')) / active.length) * 100),
    // A joined table shows its group's tab: its guests are counted once, on the tab's own table.
    guests: tables.reduce((sum, table) => sum + (table.linkedTo != null ? 0 : table.session?.guests ?? 0), 0),
    paymentPendingAmount: tables.reduce((sum, table) => {
      if (table.status !== 'PAYMENT_PENDING' || table.linkedTo != null) return sum
      const pending = Number(table.session?.pendingTotal ?? 0)
      return sum + (Number.isFinite(pending) ? pending : 0)
    }, 0)
  }
}
