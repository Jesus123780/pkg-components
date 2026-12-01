import { numberFormat } from '../../../utils'
import type { PendingOrderListItem, PendingOrderProduct } from './types'

/** Moneda con el formato global de la tienda (mismo que el resto del POS). */
export const money = (value: number): string => String(numberFormat(Number.isFinite(value) ? value : 0))

/** Número positivo o 0. */
export const amount = (value: unknown): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

/** Precio por unidad de la línea. */
export const unitOf = (product: PendingOrderProduct): number => {
  if (product.unitPrice !== undefined) return amount(product.unitPrice)
  const quantity = amount(product.ProQuantity)
  return quantity > 0 ? amount(product.ProPrice) / quantity : 0
}

export interface LineExtra { key: string, name: string, quantity: number, total: number }

/** Complementos elegidos (cantidad > 0) con su total. */
export const lineExtras = (product: PendingOrderProduct): LineExtra[] =>
  (product.dataExtra ?? [])
    .filter(extra => amount(extra?.quantity) > 0)
    .map((extra, index) => {
      const quantity = amount(extra.quantity)
      const total = extra.newExtraPrice !== undefined ? amount(extra.newExtraPrice) : amount(extra.extraPrice) * quantity
      return { key: `${extra.exPid ?? extra.extraName ?? index}`, name: extra.extraName ?? 'Complemento', quantity, total }
    })

/** Base de la línea (0 si es cortesía). */
export const lineBase = (product: PendingOrderProduct): number =>
  product.free === true ? 0 : amount(product.ProPrice)

/** Total de la línea: base + complementos. */
export const lineTotal = (product: PendingOrderProduct): number =>
  lineBase(product) + lineExtras(product).reduce((sum, extra) => sum + extra.total, 0)

/** Cambia la cantidad de una línea recalculando su base. */
export const withQuantity = (product: PendingOrderProduct, quantity: number): PendingOrderProduct => {
  const unit = unitOf(product)
  return {
    ...product,
    unitPrice: unit,
    ProQuantity: quantity,
    oldQuantity: quantity,
    ProPrice: product.free === true ? 0 : Math.round(unit * quantity * 100) / 100
  }
}

export const unitsOf = (products: readonly PendingOrderProduct[]): number =>
  products.reduce((sum, product) => sum + amount(product.ProQuantity), 0)

export interface OrderTotals { subtotal: number, discount: number, total: number, units: number }

/** Subtotal, descuento y total (el % se recalcula; el monto fijo se acota al subtotal). */
export const totalsOf = (products: readonly PendingOrderProduct[], order: Pick<PendingOrderListItem, 'discountPercent' | 'discountAmount'>): OrderTotals => {
  const subtotal = products.reduce((sum, product) => sum + lineTotal(product), 0)
  const percent = amount(order.discountPercent)
  const discount = Math.min(subtotal, percent > 0 ? Math.round(subtotal * percent) / 100 : amount(order.discountAmount))
  return { subtotal, discount, total: subtotal - discount, units: unitsOf(products) }
}

/** ¿El borrador cambia algo respecto a lo guardado? (evita solicitudes innecesarias) */
export const hasChanges = (draft: readonly PendingOrderProduct[], saved: readonly PendingOrderProduct[]): boolean =>
  draft.length !== saved.length ||
  draft.some((product, index) => product.pId !== saved[index]?.pId || amount(product.ProQuantity) !== amount(saved[index]?.ProQuantity))

/**
 * Tiempo transcurrido legible para el cajero.
 * @param iso Fecha de creación.
 * @param now Momento actual (ms).
 * @returns "Ahora", "5 min", "1 h 20 min" o "2 d".
 */
export const elapsedLabel = (iso: string, now: number): string => {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000))
  if (!Number.isFinite(minutes) || minutes < 1) return 'Ahora'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`
  return `${Math.floor(hours / 24)} d`
}

/** Minutos que llevan esperando: a partir de este umbral se resaltan. */
export const WAIT_WARNING_MINUTES = 15

export const minutesSince = (iso: string, now: number): number =>
  Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000))

export type OrderSort = 'oldest' | 'newest' | 'total'

/** Orden de la lista: la más antigua primero (FIFO) por defecto. */
export const sortOrders = <T extends Pick<PendingOrderListItem, 'createdAt' | 'total'>>(orders: readonly T[], sort: OrderSort): T[] => {
  const time = (order: T): number => new Date(order.createdAt).getTime()
  const sorted = [...orders]
  if (sort === 'total') return sorted.sort((a, b) => b.total - a.total)
  return sorted.sort((a, b) => (sort === 'oldest' ? time(a) - time(b) : time(b) - time(a)))
}

/** Búsqueda por ticket, referencia, cliente, teléfono, documento o producto. */
export const matchesSearch = (order: PendingOrderListItem, query: string): boolean => {
  const normalized = query.trim().toLocaleLowerCase()
  if (normalized === '') return true
  return [
    order.ticket,
    order.reference,
    order.customer?.name,
    order.customer?.document,
    order.customer?.phone,
    ...order.products.map(product => product.pName)
  ].some(value => String(value ?? '').toLocaleLowerCase().includes(normalized))
}

/**
 * Tope de cantidad por línea según el stock vendible en vivo.
 * El stock vendible ya descuenta lo apartado por esta orden si está en espera,
 * así que esas unidades se le devuelven; las líneas del mismo producto comparten el tope.
 * @param products Líneas del borrador.
 * @param saved Líneas guardadas (lo que la orden tiene reservado).
 * @param stock Unidades vendibles por producto (solo los que controlan stock).
 * @param reserved Si la orden mantiene su reserva (En espera o En curso).
 * @returns Máximo por línea, o null si el producto no controla stock.
 */
export const lineLimits = (
  products: readonly PendingOrderProduct[],
  saved: readonly PendingOrderProduct[],
  stock: Readonly<Record<string, number>> | undefined,
  reserved: boolean
): Array<number | null> => {
  const sumOf = (lines: readonly PendingOrderProduct[], pId: string, skip = -1): number =>
    lines.reduce((total, line, index) => (index !== skip && line.pId === pId ? total + Math.max(0, amount(line.ProQuantity)) : total), 0)
  return products.map((product, index) => {
    const pId = product.pId ?? ''
    const available = stock?.[pId]
    if (pId === '' || typeof available !== 'number' || !Number.isFinite(available)) return null
    const cap = Math.max(0, available) + (reserved ? sumOf(saved, pId) : 0)
    return Math.max(0, cap - sumOf(products, pId, index))
  })
}
