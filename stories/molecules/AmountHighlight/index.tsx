'use client'

import React, { useId } from 'react'
import { formatExactMoney } from '../../../utils/numberLocale'
import style from './styles.module.css'

/**
 * Accent of the highlight. It is a visual reinforcement only: the meaning must also be in
 * `label`, `caption` or `status` (never color alone).
 */
export type AmountHighlightTone = 'neutral' | 'positive' | 'caution'

export interface AmountHighlightProps {
  /** What the amount is (e.g. "Total a devolver"). */
  label: string
  /**
   * Exact decimal in major units as sent by the backend ("12345.6"). `null`, or a value that is
   * not an exact decimal, renders "—" and relies on `caption` to explain why.
   */
  amount: string | null
  /** ISO currency code. Defaults to the configured store currency. */
  currency?: string
  /** Secondary text under the amount (origin, explanation of a missing amount). */
  caption?: React.ReactNode
  tone?: AmountHighlightTone
  /** `md` ≈ 24 px for side panels, `lg` ≈ 30 px for the primary figure of a screen. */
  size?: 'md' | 'lg'
  /** Slot beside the label for a `StatusTag`, a `Tooltip` or a help link. */
  status?: React.ReactNode
  /** Announces amount changes politely to screen readers (e.g. a total that follows a selection). */
  live?: boolean
  className?: string
}

/**
 * Formatted amount with cents always visible, or null when there is nothing exact to show.
 * @param amount exact decimal string or null
 * @param currency ISO currency code
 * @returns formatted text or null
 */
export const formatHighlightAmount = (amount: string | null, currency?: string): string | null => {
  if (amount === null) return null
  const text = formatExactMoney(amount, { currency, hideZeroCents: false, fallback: '' })
  return text === '' ? null : text
}

/**
 * Hero figure of a screen: one label, one exact amount (never wrapped, tabular figures),
 * optional caption and status. Missing amounts render "—" with a hidden "Sin importe" for
 * assistive technology instead of an invented zero.
 */
export function AmountHighlight ({
  label, amount, currency, caption, tone = 'neutral', size = 'lg', status, live = false, className
}: AmountHighlightProps): React.ReactElement {
  const id = useId()
  const labelId = `${id}-label`
  const captionId = `${id}-caption`
  const formatted = formatHighlightAmount(amount, currency)
  const hasCaption = caption !== undefined && caption !== null && caption !== false && caption !== ''

  return (
    <div
      role='group' aria-labelledby={labelId} aria-describedby={hasCaption ? captionId : undefined}
      className={[style.highlight, className].filter(Boolean).join(' ')} data-tone={tone} data-size={size}
    >
      <div className={style.header}>
        <p id={labelId} className={style.label}>{label}</p>
        {status !== undefined && status !== null && <div className={style.status}>{status}</div>}
      </div>
      <p className={style.amount} aria-live={live ? 'polite' : undefined} aria-atomic={live ? 'true' : undefined}>
        {formatted === null
          ? <><span aria-hidden='true'>—</span><span className={style.sr_only}>Sin importe</span></>
          : <span key={formatted} className={style.value}>{formatted}</span>}
      </p>
      {hasCaption && <p id={captionId} className={style.caption}>{caption}</p>}
    </div>
  )
}
