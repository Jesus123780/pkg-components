'use client'

import React from 'react'
import { Icon, StatusTag, Text } from '../../atoms'
import type { StatusTone } from '../../atoms/StatusTag'
import { NumberFormat } from '../../atoms/NumberFormat'
import styles from './styles.module.css'

/** Exact decimal string from the API ("187300.00"). `null` renders as "No registrado", never as zero. */
export type PaymentMoney = string | null

export type PaymentBreakdownKind = 'cash' | 'card' | 'transfer' | 'mixed' | 'other'

export interface PaymentBreakdownLine {
  key: string
  label: string
  amount: PaymentMoney
}

export interface PaymentBreakdownRounding {
  /** Signed adjustment: negative when the collected cash is below the sale total. Zero rows are hidden. */
  amount: PaymentMoney
  /** Plain-language note from the backend. Shown as neutral text, never as an alert. */
  note?: string | null
}

export interface PaymentBreakdownChange {
  /** False for non-cash methods: the change row reads "No aplica" instead of a value. */
  applies: boolean
  amount: PaymentMoney
  /** A change was registered on a method that should not return change. */
  reviewRequired?: boolean
}

export interface PaymentBreakdownTrace {
  reference?: string | null
  movementId?: string | null
  account?: string | null
  registeredAt?: string | null
  cashSession?: string | null
  reconciliationRef?: string | null
}

export interface PaymentBreakdownProps {
  kind: PaymentBreakdownKind
  /** Method name as recorded ("Efectivo", "Tarjeta", "No registrado"...). */
  methodName: string
  /** Icon from the catalogue. Defaults by `kind`. */
  icon?: string
  /** Amount actually collected: the primary figure. */
  collected: PaymentMoney
  /** Sale total before cash rounding. */
  saleTotal: PaymentMoney
  rounding?: PaymentBreakdownRounding | null
  /** Amount handed over by the customer. Hidden when `undefined`; shows "No registrado" when `null`. */
  received?: PaymentMoney | undefined
  change?: PaymentBreakdownChange | null
  /** Distribution across methods for mixed or partial payments. */
  lines?: readonly PaymentBreakdownLine[] | null
  /** Status of the payment (e.g. confirmed, pending). */
  status?: { tone: StatusTone, label: string } | null
  /** Progressive disclosure: accounting and traceability, collapsed by default. */
  trace?: PaymentBreakdownTrace | null
  currency?: string
  className?: string
}

const DEFAULT_ICON: Record<PaymentBreakdownKind, string> = {
  cash: 'IconBanknote',
  card: 'IconCreditCard',
  transfer: 'IconTransfer',
  mixed: 'IconSplitPayment',
  other: 'IconWallet'
}

const TRACE_LABELS: Record<keyof PaymentBreakdownTrace, string> = {
  reference: 'Referencia de pago',
  movementId: 'Movimiento financiero',
  account: 'Cuenta contable',
  registeredAt: 'Registrado',
  cashSession: 'Caja y sesión',
  reconciliationRef: 'Conciliación'
}

const isNegative = (value: PaymentMoney): boolean => value !== null && value.trim().startsWith('-')
const isZero = (value: PaymentMoney): boolean => value === null || /^-?0+(\.0+)?$/.test(value.trim())

/**
 * Payment summary for a sale. Hierarchy: collected amount first, then the adjustments that explain
 * the difference from the sale total, then received/change, and finally accounting traceability.
 * @param props - Adapted payment data. Monetary values are exact decimal strings.
 * @returns A labelled section.
 */
export function PaymentBreakdown ({
  kind,
  methodName,
  icon,
  collected,
  saleTotal,
  rounding,
  received,
  change,
  lines,
  status,
  trace,
  currency,
  className
}: PaymentBreakdownProps): React.ReactElement {
  const headingId = React.useId()
  // Un ajuste sin importe válido se muestra como "No registrado", nunca se oculta en silencio.
  const showRounding = rounding != null && (rounding.amount === null || !isZero(rounding.amount))
  const showLines = lines != null && lines.length > 0
  const traceEntries = trace
    ? (Object.keys(TRACE_LABELS) as Array<keyof PaymentBreakdownTrace>).filter(k => trace[k] != null && trace[k] !== '')
    : []

  return (
    <section className={[styles.root, className].filter(Boolean).join(' ')} aria-labelledby={headingId}>
      <header className={styles.header}>
        <h2 id={headingId} className={styles.title}>Método de pago</h2>
        {status && <StatusTag tone={status.tone} label={status.label} size='sm' />}
      </header>

      <div className={styles.method}>
        <span className={styles.methodIcon} aria-hidden='true'>
          <Icon icon={icon ?? DEFAULT_ICON[kind]} size={18} color='currentColor' />
        </span>
        <span className={styles.methodName}>{methodName}</span>
      </div>

      <div className={styles.collected}>
        <span className={styles.collectedLabel}>Importe cobrado</span>
        <span className={styles.collectedValue}>
          {collected === null
            ? <span className={styles.unavailable}>No registrado</span>
            : <NumberFormat value={collected} currency={currency} hideZeroCents={false} />}
        </span>
      </div>

      <dl className={styles.ledger}>
        <div className={styles.row}>
          <dt>Total de la venta</dt>
          <dd><NumberFormat value={saleTotal} currency={currency} hideZeroCents={false} /></dd>
        </div>

        {showRounding && (
          <div className={styles.row} data-kind='adjustment'>
            <dt>
              <span className={styles.adjustIcon} aria-hidden='true'><Icon icon='IconRounding' size={14} color='currentColor' /></span>
              Redondeo de efectivo
              <StatusTag tone='progress' label='Ajuste' size='sm' hideIcon />
            </dt>
            <dd data-sign={isNegative(rounding.amount) ? 'deduction' : 'additional'}>
              {rounding.amount === null
                ? <span className={styles.unavailable}>No registrado</span>
                : <NumberFormat value={rounding.amount} currency={currency} hideZeroCents={false} />}
            </dd>
          </div>
        )}
      </dl>

      {showRounding && rounding.note && <p className={styles.note}><Icon icon='IconInfo' size={14} color='currentColor' /> {rounding.note}</p>}

      {showLines && (
        <dl className={styles.ledger} aria-label='Distribución por método de pago'>
          {lines.map(line => (
            <div key={line.key} className={styles.row}>
              <dt>{line.label}</dt>
              <dd>{line.amount === null ? <span className={styles.unavailable}>No registrado</span> : <NumberFormat value={line.amount} currency={currency} hideZeroCents={false} />}</dd>
            </div>
          ))}
        </dl>
      )}

      {(received !== undefined || change != null) && (
        <dl className={`${styles.ledger} ${styles.settlement}`}>
          {received !== undefined && (
            <div className={styles.row}>
              <dt>Importe recibido</dt>
              <dd>{received === null ? <span className={styles.unavailable}>No registrado</span> : <NumberFormat value={received} currency={currency} hideZeroCents={false} />}</dd>
            </div>
          )}
          {change != null && (
            <div className={styles.row} data-kind='change'>
              <dt>
                <span className={styles.adjustIcon} aria-hidden='true'><Icon icon='IconChange' size={14} color='currentColor' /></span>
                Cambio entregado
                {change.reviewRequired && <StatusTag tone='review' label='Revisar' size='sm' hideIcon />}
              </dt>
              <dd>
                {!change.applies
                  ? <span className={styles.unavailable}>No aplica</span>
                  : change.amount === null
                    ? <span className={styles.unavailable}>No registrado</span>
                    : <NumberFormat value={change.amount} currency={currency} hideZeroCents={false} />}
              </dd>
            </div>
          )}
        </dl>
      )}

      {traceEntries.length > 0 && (
        <details className={styles.trace}>
          <summary className={styles.traceSummary}>
            <Icon icon='IconLedgerEntry' size={14} color='currentColor' />
            <Text as='span' size='sm'>Trazabilidad contable</Text>
          </summary>
          <dl className={styles.traceList}>
            {traceEntries.map(key => (
              <div key={key} className={styles.traceRow}>
                <dt>{TRACE_LABELS[key]}</dt>
                <dd>{trace?.[key]}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </section>
  )
}
