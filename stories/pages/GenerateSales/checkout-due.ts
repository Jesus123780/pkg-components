import type { CashCheckoutView } from './CashPaymentFields'

export type CheckoutDueLineKey = 'merchandise' | 'delivery' | 'tip' | 'rounding'

export interface CheckoutDueLine {
  key: CheckoutDueLineKey
  label: string
  /** Con signo: el redondeo es negativo. */
  amount: number
}

export interface CheckoutDue {
  /** "A cobrar en efectivo" con redondeo aceptado; "A cobrar" en otro caso. */
  title: string
  /** Lo que el cliente paga ahora en caja (payable con redondeo, total sin él). */
  amount: number
  /** Valor con el que se registra la venta (antes del redondeo de efectivo). */
  saleTotal: number
  rounded: boolean
  /** Desglose que suma exactamente `amount`: mercancía + domicilio + propina + redondeo. */
  lines: CheckoutDueLine[]
  /** Descuento ya aplicado dentro de la mercancía (informativo; no se vuelve a restar). */
  discount: number
}

/**
 * Lo que se cobra según el hook de cobro (única fuente): sin reglas propias.
 * `subtotal` ya es neto de descuentos y `total = subtotal + delivery + tip`; el redondeo
 * solo existe en efectivo aceptado (`payable = total + rounding`; rounding < 0 a favor del cliente, > 0 a favor del comercio).
 * @param cash - Estado del cobro del hook.
 * @param discount - Descuento comercial ya aplicado (resumen contable), solo informativo.
 * @returns El cobro resuelto o null si los importes aún no son válidos.
 */
export const resolveCheckoutDue = (cash: CashCheckoutView | undefined | null, discount = 0): CheckoutDue | null => {
  if (cash === undefined || cash === null || !cash.amountsValid || !cash.hasItems) return null
  const payable = typeof cash.payable === 'number' ? cash.payable : null
  const rounding = cash.kind === 'cash' && (cash.rounding ?? 0) !== 0 && payable !== null ? (cash.rounding ?? 0) : 0
  const rounded = rounding !== 0 && payable !== null
  const tip = cash.tip ?? 0
  const lines: CheckoutDueLine[] = [{ key: 'merchandise', label: 'Mercancía', amount: cash.subtotal }]
  if (cash.delivery > 0) lines.push({ key: 'delivery', label: 'Domicilio', amount: cash.delivery })
  if (tip > 0) lines.push({ key: 'tip', label: 'Propina', amount: tip })
  if (rounded) lines.push({ key: 'rounding', label: 'Redondeo', amount: rounding })
  return {
    title: rounded ? 'A cobrar en efectivo' : 'A cobrar',
    amount: rounded && payable !== null ? payable : cash.total,
    saleTotal: cash.total,
    rounded,
    lines,
    discount: Number.isFinite(discount) && discount > 0 ? discount : 0
  }
}

/** Hay algo más que mercancía: vale la pena mostrar el desglose. */
export const hasDueAdjustments = (due: CheckoutDue): boolean => due.lines.length > 1 || due.discount > 0
