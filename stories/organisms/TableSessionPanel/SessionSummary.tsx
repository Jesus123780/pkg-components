'use client'

import React from 'react'

import { numberFormat } from '../../../utils'
import { CopyToClipboard } from '../../atoms/CopyToClipboard'
import { Icon } from '../../atoms/Icon'
import { chargeAmount, perGuest, type LineTaxView, type SessionFinance, type SessionTaxesView } from './finance'
import styles from './summary.module.css'

interface SessionSummaryProps {
  finance: SessionFinance
  consumed: string
  paid: string
  pending: string
  guests?: number | null
  /** Plain-text account (to paste in a chat or a note). */
  copyText: string
  /** Taxes resolved by the engine; omitted = no tax rows. */
  taxes?: SessionTaxesView | null
}

const money = (value: number | string): string => String(numberFormat(Number(value)))

/** One rate of the tax breakdown: label, taxable base and tax. */
const TaxRow: React.FC<{ row: LineTaxView }> = ({ row }) => (
  <div className={styles.muted} data-testid='session-tax-row'><dt>{row.label} (base {money(row.base)})</dt><dd>{money(row.amount)}</dd></div>
)

/**
 * Money context of the tab before charging: what it is made of (products, extras, discounts
 * already applied, taxes by rate), what was paid, what is left and how much per guest.
 */
export const SessionSummary: React.FC<SessionSummaryProps> = ({ finance, consumed, paid, pending, guests, copyText, taxes }) => {
  const rows = taxes?.totals.byCode ?? []
  const includedRows = rows.filter(row => row.included)
  const addedRows = rows.filter(row => !row.included)
  const added = taxes?.totals.added ?? 0
  const charge = chargeAmount(pending, taxes)
  const share = perGuest(String(charge), guests)
  const paidAmount = Number(paid)

  return (
    <details className={styles.summary} open>
      <summary className={styles.head}>
        <span className={styles.headTitle}>
          <Icon icon='IconCashRegister' size={16} color='currentColor' style={{ cursor: 'inherit' }} />
          Resumen para cobrar
        </span>
        <span className={styles.headMeta}>{finance.lines} {finance.lines === 1 ? 'línea' : 'líneas'} · {finance.units} {finance.units === 1 ? 'unidad' : 'unidades'}</span>
      </summary>

      <dl className={styles.rows}>
        <div><dt>Productos</dt><dd>{money(finance.products)}</dd></div>
        {finance.extras > 0 && <div><dt>Adicionales</dt><dd>{money(finance.extras)}</dd></div>}
        {/* Informative: already inside the prices above. */}
        {(taxes?.totals.included ?? 0) > 0 && <div className={styles.muted}><dt>Impuestos incluidos</dt><dd>{money(taxes?.totals.included ?? 0)}</dd></div>}
        {includedRows.map(row => <TaxRow key={`i-${row.code}`} row={row} />)}
        <div className={styles.strong}><dt>Consumido</dt><dd>{money(consumed)}</dd></div>
        {/* Informative: the products above are already charged at the discounted price, nothing is subtracted. */}
        {finance.savings > 0 && <div className={styles.savings}><dt>Ahorro del cliente (incluido)</dt><dd>{money(finance.savings)}</dd></div>}
        {paidAmount > 0 && <div className={styles.positive}><dt>Pagado</dt><dd>−{money(paid)}</dd></div>}
        {added > 0 && <div><dt>+ Impuestos</dt><dd>+{money(added)}</dd></div>}
        {addedRows.map(row => <TaxRow key={`a-${row.code}`} row={row} />)}
        <div className={styles.pending}><dt>Por cobrar</dt><dd>{money(charge)}</dd></div>
        {share !== null && (guests ?? 0) > 1 && (
          <div className={styles.muted}><dt>Por persona ({guests})</dt><dd>{money(share)}</dd></div>
        )}
      </dl>

      {(finance.comments > 0 || finance.voidedLines > 0 || finance.repriceDelta !== 0 || finance.inactive > 0 || finance.missing > 0) && (
        <ul className={styles.flags}>
          {finance.comments > 0 && (
            <li><Icon icon='IconComment' size={13} color='currentColor' style={{ cursor: 'inherit' }} /> {finance.comments} {finance.comments === 1 ? 'producto con nota' : 'productos con nota'} del cliente</li>
          )}
          {finance.voidedLines > 0 && (
            <li><Icon icon='IconCancel' size={13} color='currentColor' style={{ cursor: 'inherit' }} /> {finance.voidedLines} {finance.voidedLines === 1 ? 'anulado' : 'anulados'} por {money(finance.voidedAmount)} (no se cobran)</li>
          )}
          {finance.repriceDelta !== 0 && (
            <li className={styles.info}>
              <Icon icon='IconInfo' size={13} color='currentColor' style={{ cursor: 'inherit' }} />
              {' '}A precios de hoy la cuenta {finance.repriceDelta > 0 ? 'subiría' : 'bajaría'} {money(Math.abs(finance.repriceDelta))}
            </li>
          )}
          {finance.inactive > 0 && (
            <li className={styles.warning}>
              <Icon icon='IconWarning' size={13} color='currentColor' style={{ cursor: 'inherit' }} />
              {' '}{finance.inactive} {finance.inactive === 1 ? 'producto inactivo' : 'productos inactivos'} en el catálogo
            </li>
          )}
          {finance.missing > 0 && (
            <li className={styles.warning}>
              <Icon icon='IconWarning' size={13} color='currentColor' style={{ cursor: 'inherit' }} />
              {' '}{finance.missing} {finance.missing === 1 ? 'producto' : 'productos'} sin datos del catálogo
            </li>
          )}
        </ul>
      )}

      <div className={styles.copy}>
        <CopyToClipboard copiedMessage='Cuenta copiada' label='Copiar cuenta' showText={false} text={copyText} />
      </div>
    </details>
  )
}
