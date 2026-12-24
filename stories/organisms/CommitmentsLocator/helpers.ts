import type { StatusTone } from '../../atoms/StatusTag'
import type { CommitmentLocation } from './types'

export const units = (value: number): string => `${value} ${value === 1 ? 'unidad' : 'unidades'}`
export const sinceLabel = (iso: string, now: number): string => {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000))
  if (!Number.isFinite(minutes)) return 'Fecha no disponible'
  if (minutes < 1) return 'hace un momento'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} h${minutes % 60 > 0 ? ` ${minutes % 60} min` : ''}`
  return `hace ${Math.floor(hours / 24)} d`
}
export const ANOMALY_LABEL: Record<NonNullable<CommitmentLocation['anomaly']>, string> = {
  ORPHAN_RESERVATION: 'Reserva sin pedido asociado',
  CLOSED_TABLE_WITH_ACTIVE_RESERVATIONS: 'Mesa cerrada con unidades apartadas',
  COMPLETED_SALE_WITH_ACTIVE_RESERVATIONS: 'Venta cobrada con unidades apartadas',
  INVALID_RESERVATION_REFERENCE: 'Pedido anulado con unidades apartadas',
  UNKNOWN_OWNER: 'Sin responsable identificable'
}
export const authorizedDetail = (entry: CommitmentLocation): CommitmentLocation['detail'] => entry.access === 'ALLOWED' ? entry.detail : null
export const titleOf = (entry: CommitmentLocation): string => {
  if (entry.anomaly != null) return ANOMALY_LABEL[entry.anomaly]
  const detail = authorizedDetail(entry)
  if (detail == null) return entry.source === 'TABLE' ? 'Una mesa' : 'Un pedido pendiente'
  return entry.source === 'TABLE' ? detail.tableName || 'Mesa' : detail.ticket || 'Pedido pendiente'
}
const WAITLIST_STATUS: Record<string, { label: string, tone: StatusTone }> = {
  PENDING: { label: 'En espera', tone: 'pending' },
  IN_PROGRESS: { label: 'En curso', tone: 'progress' }
}
export const tagOf = (entry: CommitmentLocation): { label: string, tone: StatusTone } => {
  if (entry.anomaly != null) return { label: 'Inconsistente', tone: 'review' }
  if (entry.access === 'DENIED') return { label: 'Sin acceso', tone: 'expired' }
  if (entry.source === 'TABLE') return { label: 'Mesa abierta', tone: 'progress' }
  return WAITLIST_STATUS[authorizedDetail(entry)?.status ?? ''] ?? { label: 'Pendiente', tone: 'pending' }
}
export const deniedMessage = (entry: CommitmentLocation): string => entry.anomaly != null || entry.reason === 'ANOMALY_REVIEW'
  ? 'Requiere revisión administrativa: estas unidades siguen apartadas sin un pedido activo.'
  : entry.reason === 'UNKNOWN_HANDLER'
    ? 'No se pudo determinar quién lo atiende. Solo un administrador puede ver el detalle.'
    : `Lo atiende otro empleado. Solo quien ${entry.source === 'TABLE' ? 'maneja la mesa' : 'lo mandó a pendiente o lo tiene tomado'} o un administrador puede ver el detalle.`
export const normalizeSearch = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export const matchesEntry = (entry: CommitmentLocation, query: string, status: string): boolean => {
  const label = tagOf(entry).label
  if (status !== '' && label !== status) return false
  const detail = authorizedDetail(entry)
  const fields = [label, titleOf(entry), entry.source === 'TABLE' ? 'Mesa' : 'Pedido pendiente', detail?.ticket, detail?.tableName, detail?.sessionId, detail?.customerName, detail?.reference, ...(detail?.handlers.map(handler => handler.name) ?? [])]
  return normalizeSearch(fields.filter(Boolean).join(' ')).includes(normalizeSearch(query))
}
export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
export const isReleasable = (entry: CommitmentLocation): boolean => entry.anomaly != null && entry.anomaly !== 'UNKNOWN_OWNER'
export const validDate = (value?: string | null): Date | null => {
  if (!value) return null
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}
const count = (value: number, one: string, many: string): string => `${value} ${value === 1 ? one : many}`
/** «2 mesas», «1 mesa y 1 pedido en espera»: dónde están las unidades, según los orígenes reales. */
export const placesLabel = (entries: CommitmentLocation[]): string => {
  const healthy = entries.filter(entry => entry.anomaly == null)
  const tables = healthy.filter(entry => entry.source === 'TABLE').length
  const orders = healthy.length - tables
  const review = entries.length - healthy.length
  const parts = [
    tables > 0 ? count(tables, 'mesa', 'mesas') : null,
    orders > 0 ? count(orders, 'pedido en espera', 'pedidos en espera') : null,
    review > 0 ? count(review, 'reserva por revisar', 'reservas por revisar') : null
  ].filter((part): part is string => part != null)
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}` : parts[0] ?? ''
}
