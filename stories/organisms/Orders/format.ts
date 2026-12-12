import { formatExactMoney } from '../../../utils/numberLocale'

export function orderMoney (value: string | null | undefined, currency?: string): string {
  return formatExactMoney(value, { currency, hideZeroCents: true })
}
