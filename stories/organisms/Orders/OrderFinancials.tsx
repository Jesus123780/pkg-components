'use client'

import React, { useId, useState } from 'react'
import { StatusTag, Text } from '../../atoms'
import { Options } from '../../molecules/Acordion'
import { FinancialLedger } from '../../molecules/FinancialLedger'
import type { OrderFinancialDetail, OrderFinancialRow } from './types'
import style from './Orders.module.css'

const financialTotalKeys = new Set(['payableTotal', 'netTotal', 'net'])
const financialSubtotalKeys = new Set(['lineSubtotal', 'productNet', 'subtotal'])

/**
 * Payment summary rows on the shared financial ledger, so totals and subtotals carry the same
 * visual hierarchy as the product breakdown.
 * @param props - Rows and currency.
 * @param props.rows - Settled rows of the sale.
 * @param props.currency - ISO currency code.
 * @returns A ledger.
 */
export function FinancialRows ({ rows, currency }: { rows: readonly OrderFinancialRow[], currency?: string }): React.ReactElement {
  return (
    <FinancialLedger currency={currency} className={style.financial_breakdown} rows={rows.map(row => ({
      ...row,
      emphasis: row.unit === 'MONEY' && financialTotalKeys.has(row.key)
        ? 'total'
        : row.unit === 'MONEY' && financialSubtotalKeys.has(row.key) ? 'strong' : 'normal'
    }))} />
  )
}

export function OrderFinancials ({ financial, currency }: { financial: OrderFinancialDetail, currency?: string }): React.ReactElement {
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  return (
    <section className={style.financial_section} aria-label='Resumen de pago'>
      <Text as='h4' size='md' font='semibold'>Resumen de pago</Text>
      <FinancialRows rows={financial.rows} currency={currency} />
      {financial.roundingMessage != null && <Text as='p' size='sm' color='gray-dark' className={style.rounding_message}>{financial.roundingMessage}</Text>}
      {!financial.verified && <StatusTag label='Desglose por revisar' tone='review' size='sm' />}
      {(financial.calculationRows.length > 0 || financial.warnings.length > 0) && (
        <Options variant='ghost' density='compact' motion index={`calculation-${id}`} active={expanded}
          label={financial.verified ? 'Cálculo detallado' : 'Cálculo de referencia'}
          handleClick={() => setExpanded(previous => !previous)} className={style.disclosure}>
          <FinancialRows rows={financial.calculationRows} currency={currency} />
          {financial.warnings.length > 0 && <div className={style.calculation_warnings}>
            <Text as='p' size='sm'>Advertencias de conciliación</Text>
            <ul>{financial.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
          </div>}
        </Options>
      )}
    </section>
  )
}
