'use client'

import React, { useState } from 'react'
import { StatusTag, Text } from '../../atoms'
import { NumberFormat } from '../../atoms/NumberFormat'
import { FinancialLedger, FinancialLedgerHeading } from '../../molecules/FinancialLedger'
import type { OrderProductFinancialGroup, OrderProductFinancialRow, OrderProductFinancials } from './types'
import style from './OrderProductBreakdown.module.css'

const isZero = (row: OrderProductFinancialRow): boolean =>
  row.unit === 'MONEY' && row.value !== null && Number(row.value) === 0 && row.alwaysVisible !== true &&
  row.effect !== 'TOTAL' && row.emphasis !== 'total'

function Group ({ group, currency, showZeros }: { group: OrderProductFinancialGroup, currency?: string, showZeros: boolean }): React.ReactElement | null {
  const rows = group.rows.filter(row => showZeros || !isZero(row))
  if (rows.length === 0 && (group.tags?.length ?? 0) === 0) return null

  return (
    <section className={style.group} aria-label={group.title}>
      <div className={style.group_header}>
        <FinancialLedgerHeading icon={group.icon} title={group.title} />
        {group.tags?.map(tag => <StatusTag key={tag.label} label={tag.label} tone={tag.tone} size='sm' />)}
      </div>
      {rows.length > 0 && <FinancialLedger rows={rows} currency={currency} label={group.title} />}
      {group.note !== undefined && <Text as='p' size='xs' color='gray-dark' className={style.note}>{group.note}</Text>}
    </section>
  )
}

/**
 * Audit view of a sold line, organised by accounting concept. Presentational: every amount and
 * every classification arrives already settled; the zero-value toggle only filters rows.
 * @param props - Grouped financials of the line.
 * @returns The grouped breakdown.
 */
export function OrderProductBreakdown ({ financials, currency }: { financials: OrderProductFinancials, currency?: string }): React.ReactElement {
  const [showZeros, setShowZeros] = useState(false)
  const hiddenCount = financials.groups.reduce((sum, group) => sum + group.rows.filter(isZero).length, 0)

  return (
    <div className={style.breakdown}>
      {financials.calculation !== undefined && (
        <section className={style.calculation} aria-label='Cómo se obtuvo el total de la línea'>
          <Text as='h5' size='sm' font='semibold'>Cómo se obtuvo el total</Text>
          <ol>
            {financials.calculation.steps.map(step => (
              <li key={step.key} data-final={step.operator === '=' ? true : undefined}>
                <span className={style.operator} aria-hidden='true'>{step.operator}</span>
                <span className={style.step_label}><span className={style.sr_only}>{step.operator === '+' ? 'Más ' : step.operator === '−' ? 'Menos ' : step.operator === '=' ? 'Igual a ' : ''}</span>{step.label}</span>
                <span className={style.step_value}><NumberFormat value={step.value} currency={currency} hideZeroCents={false} /></span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {financials.unreconciled === true && (
        <div className={style.unreconciled} role='note'>
          <StatusTag label='Por revisar' tone='review' size='sm' />
          <Text as='p' size='xs' color='gray-dark'>Los componentes registrados no suman el total de la línea; se muestran tal como se guardaron.</Text>
        </div>
      )}
      {financials.groups.map(group => <Group key={group.id} group={group} currency={currency} showZeros={showZeros} />)}
      {hiddenCount > 0 && (
        <button type='button' className={style.zero_toggle} aria-pressed={showZeros} onClick={() => setShowZeros(previous => !previous)}>
          {showZeros ? 'Ocultar conceptos sin importe' : `Mostrar conceptos sin importe (${hiddenCount})`}
        </button>
      )}
    </div>
  )
}
