'use client'

import React from 'react'
import { Icon, StatusTag, Text } from '../../atoms'
import type { StatusTone } from '../../atoms/StatusTag'
import { NumberFormat } from '../../atoms/NumberFormat'
import { formatNumber } from '../../../utils/numberLocale'
import { Tooltip } from '../../atoms/Tooltip'
import { PercentBadge } from '../PercentBadge'
import style from './styles.module.css'

export type FinancialEmphasis = 'muted' | 'normal' | 'strong' | 'total'

export interface FinancialLedgerTag {
  label: string
  tone: StatusTone
}

export interface FinancialLedgerRow {
  key: string
  label: string
  /** Exact decimal string. `null` renders as "No registrado", never as zero. */
  value: string | null
  unit: 'MONEY' | 'PERCENT' | 'COUNT' | 'TEXT'
  effect: 'ADD' | 'SUBTRACT' | 'INFO' | 'TOTAL'
  /** Visual weight. Defaults to `total` for TOTAL rows and `normal` otherwise. */
  emphasis?: FinancialEmphasis
  /** Plain-language explanation shown on hover and keyboard focus. */
  hint?: string
  tag?: FinancialLedgerTag
  /** Depth: 1 groups the row under the previous level-0 row (e.g. an extra's own amounts). */
  level?: 0 | 1
}

export interface FinancialLedgerProps {
  rows: readonly FinancialLedgerRow[]
  currency?: string
  /** Accessible name of the list. */
  label?: string
  className?: string
}

const sign = (row: FinancialLedgerRow): 'additional' | 'deduction' | undefined => {
  if (row.value === null || !(Number(row.value) > 0)) return undefined
  return row.effect === 'SUBTRACT' ? 'deduction' : row.effect === 'ADD' ? 'additional' : undefined
}

function Value ({ row, currency }: { row: FinancialLedgerRow, currency?: string }): React.ReactElement {
  if (row.value === null) return <span className={style.unavailable}>No registrado</span>
  if (row.unit === 'MONEY') return <span className={style.money}><NumberFormat value={row.value} currency={currency} sign={sign(row)} hideZeroCents={false} /></span>
  if (row.unit === 'PERCENT') {
    return Number(row.value) !== 0 && row.effect === 'SUBTRACT'
      ? <span className={style.percent}><PercentBadge percentOverride={-Number(row.value)} precision={Number(row.value) % 1 === 0 ? 0 : 2} size='small' showSign={false} /></span>
      : <span className={style.money}>{formatNumber(Number(row.value), { maximumFractionDigits: 2 })}&nbsp;%</span>
  }
  if (row.unit === 'COUNT') return <span className={style.money}>{formatNumber(Number(row.value))}</span>

  return <span className={style.text}>{row.value}</span>
}

/**
 * Label / amount rows with a visual hierarchy: muted, normal, strong and total. Shared by the
 * product breakdown and the payment summary so both read as the same financial language.
 * @param props - Rows and presentation options.
 * @returns A description list.
 */
export function FinancialLedger ({ rows, currency, label, className }: FinancialLedgerProps): React.ReactElement {
  return (
    <dl className={[style.ledger, className].filter(Boolean).join(' ')} aria-label={label}>
      {rows.map(row => {
        const emphasis = row.emphasis ?? (row.effect === 'TOTAL' ? 'total' : 'normal')
        return (
          <div key={row.key} className={style.row} data-emphasis={emphasis} data-effect={row.effect} data-total={emphasis === 'total' ? true : undefined} data-level={row.level}>
            <dt>
              <span className={style.label}>{row.label}</span>
              {row.hint !== undefined && (
                <Tooltip text={row.hint} position='top'>
                  <button type='button' className={style.hint} aria-label={`Qué significa: ${row.label}`}>
                    <Icon icon='IconInfo' size={12} color='currentColor' />
                  </button>
                </Tooltip>
              )}
              {row.tag !== undefined && <StatusTag label={row.tag.label} tone={row.tag.tone} size='sm' hideIcon />}
            </dt>
            <dd><Value row={row} currency={currency} /></dd>
          </div>
        )
      })}
    </dl>
  )
}

export function FinancialLedgerHeading ({ icon, title }: { icon: 'IconBox' | 'IconTag' | 'IconInvoice' | 'IconPlus' | 'IconDollar' | 'IconInfo', title: string }): React.ReactElement {
  return (
    <div className={style.heading}>
      <span className={style.heading_icon} aria-hidden='true'><Icon icon={icon} size={14} color='currentColor' /></span>
      <Text as='h5' size='sm' font='semibold'>{title}</Text>
    </div>
  )
}
