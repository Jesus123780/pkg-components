import { numberFormat } from '../../../utils'
export interface CheckoutAccounting {
  gross: number
  discount: number
  net: number
}

export type CheckoutActionTarget = 'payment' | 'cash-session' | 'delivery' | 'cash-received' | 'confirmation' | 'recovery' | 'discount'
export interface CheckoutAction {
  target: CheckoutActionTarget
  label: string
  message: string
}

export const formatCheckoutMoney = (value: number): string =>
  Number.isFinite(value) ? String(numberFormat(value, { style: 'currency', minimumFractionDigits: 2, maximumFractionDigits: 2 })) : '—'
