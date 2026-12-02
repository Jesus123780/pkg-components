import { numberFormat } from '../../../utils'
export interface CheckoutAccounting {
  gross: number
  discount: number
  net: number
  /** Impuestos del carrito (informativo si van incluidos; suma si son excluidos). */
  tax?: CheckoutTaxLine | null
}

export interface CheckoutTaxLine {
  /** Tarifa única ("INC 8%") o "impuestos" si hay varias. */
  label: string
  /** D-14: impuesto de la cortesía (bolsa regalada) a cargo del comercio; no suma a lo cobrado. */
  borne?: number
  amount: number
  included: boolean
}

export type CheckoutActionTarget = 'payment' | 'cash-session' | 'delivery' | 'cash-received' | 'confirmation' | 'recovery' | 'discount'
export interface CheckoutAction {
  target: CheckoutActionTarget
  label: string
  message: string
}

export const formatCheckoutMoney = (value: number): string =>
  Number.isFinite(value) ? String(numberFormat(value, { style: 'currency', minimumFractionDigits: 2, maximumFractionDigits: 2 })) : '—'
