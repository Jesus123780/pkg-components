import type { StatusTone } from '../../atoms/StatusTag'
import type { CommitmentLocation } from './types'

export const units = (value: number): string => `${value} ${value === 1 ? 'unidad' : 'unidades'}`

export const sinceLabel = (iso: string, now: number): string => {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000))
  if (!Number.isFinite(minutes) || minutes < 1) return 'hace un momento'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} h${minutes % 60 > 0 ? ` ${minutes % 60} min` : ''}`
  return `hace ${Math.floor(hours / 24)} d`
}

export const titleOf = (entry: CommitmentLocation): string => {
  if (entry.source === 'TABLE') return entry.detail?.tableName ?? 'Mesa'
  const ticket = entry.detail?.ticket
  return ticket != null && ticket !== '' ? `Pendiente ${ticket}` : 'Pedido pendiente'
}

const WAITLIST_STATUS: Record<string, { label: string, tone: StatusTone }> = {
  PENDING: { label: 'En espera', tone: 'pending' },
  IN_PROGRESS: { label: 'En curso', tone: 'progress' }
}

export const ANOMALY_LABEL: Record<NonNullable<CommitmentLocation['anomaly']>, string> = {
  ORPHAN_RESERVATION: 'Reserva sin pedido asociado',
  CLOSED_TABLE_WITH_ACTIVE_RESERVATIONS: 'Mesa cerrada con unidades apartadas',
  COMPLETED_SALE_WITH_ACTIVE_RESERVATIONS: 'Venta cobrada con unidades apartadas',
  INVALID_RESERVATION_REFERENCE: 'Pedido anulado con unidades apartadas',
  UNKNOWN_OWNER: 'Sin responsable identificable'
}

/** Tag of an origin: anomaly first (never shown as a normal origin), then its state or "Sin acceso". */
export const tagOf = (entry: CommitmentLocation): { label: string, tone: StatusTone } => {
  if (entry.anomaly != null) return { label: 'Inconsistente', tone: 'review' }
  if (entry.access === 'DENIED') return { label: 'Sin acceso', tone: 'expired' }
  if (entry.source === 'TABLE') return { label: 'Mesa abierta', tone: 'progress' }
  return WAITLIST_STATUS[entry.detail?.status ?? ''] ?? { label: 'Pendiente', tone: 'pending' }
}

export const deniedMessage = (entry: CommitmentLocation): string => entry.anomaly != null || entry.reason === 'ANOMALY_REVIEW'
  ? 'Requiere revisión administrativa: estas unidades siguen apartadas sin un pedido activo.'
  : entry.reason === 'UNKNOWN_HANDLER'
  ? 'No se pudo determinar quién lo atiende. Solo un administrador puede ver el detalle.'
  : `Lo atiende otro empleado. Solo quien ${entry.source === 'TABLE' ? 'maneja la mesa' : 'lo mandó a pendiente o lo tiene tomado'} o un administrador puede ver el detalle.`

export const handlersLabel = (entry: CommitmentLocation): string | null => {
  const names = (entry.detail?.handlers ?? []).map(handler => handler.name ?? 'Empleado sin nombre')
  return names.length > 0 ? names.join(', ') : null
}
