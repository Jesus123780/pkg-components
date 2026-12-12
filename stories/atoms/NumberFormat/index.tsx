import type { ReactElement } from 'react'

import { formatExactMoney } from '../../../utils/numberLocale'

export interface NumberFormatProps {
  /** Exact decimal from the API, or an amount in minor units as bigint. */
  value: string | bigint | null | undefined
  /** ISO currency code. Defaults to the configured store currency. */
  currency?: string
  hideZeroCents?: boolean
  /** Presentation sign for an additional amount or a deduction. */
  sign?: 'additional' | 'deduction'
}

export function NumberFormat ({ value, currency, hideZeroCents = true, sign }: NumberFormatProps): ReactElement {
  const formatted = formatExactMoney(value, { currency, hideZeroCents })
  const prefix = formatted === '—' || formatted.startsWith('−')
    ? ''
    : sign === 'additional' ? '+\u00a0' : sign === 'deduction' ? '− ' : ''
  return <span>{prefix}{formatted}</span>
}
