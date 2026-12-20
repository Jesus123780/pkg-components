'use client'

import React from 'react'
import { Icon, StatusTag, Text } from '../../atoms'
import { Tooltip } from '../../atoms/Tooltip'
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
  /** Header toggles the breakdown (disclosure). Default false keeps it always open. */
  collapsible?: boolean
  /** Initial state when `collapsible`. Default false (collapsed). */
  defaultOpen?: boolean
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

/** Decimal exacto válido (mismo criterio que `formatExactMoney`); cualquier otro valor cuenta como no registrado. */
const isValidMoney = (value: PaymentMoney): value is string => value !== null && /^-?\d+(\.\d+)?$/.test(value.trim())
const isNegative = (value: PaymentMoney): boolean => isValidMoney(value) && value.trim().startsWith('-')
const isZero = (value: PaymentMoney): boolean => isValidMoney(value) && /^-?0+(\.0+)?$/.test(value.trim())

const ROUNDING_HINT = 'Diferencia entre el total de la venta y el efectivo cobrado. Es un ajuste de caja, no un descuento ni una devolución.'

/** Importe con formato del comercio; `null` o un valor no decimal se muestra como «No registrado», nunca como cero. */
const Money = ({ value, currency, signed = false }: { value: PaymentMoney, currency?: string, signed?: boolean }): React.ReactElement => {
  if (!isValidMoney(value)) return <span className={styles.unavailable}>No registrado</span>
  // Los negativos ya traen su signo desde NumberFormat; un ajuste positivo lo muestra explícito.
  const plus = signed && !isNegative(value) && !isZero(value)
  return <>{plus && '+\u00a0'}<NumberFormat value={value} currency={currency} hideZeroCents={false} /></>
}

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
  className,
  collapsible = false,
  defaultOpen = false
}: PaymentBreakdownProps): React.ReactElement {
  const headingId = React.useId()
  const bodyId = React.useId()
  const [open, setOpen] = React.useState(defaultOpen)
  // Un ajuste sin importe válido se muestra como "No registrado", nunca se oculta en silencio.
  const showRounding = rounding != null && !isZero(rounding.amount)
  const roundingValid = showRounding && isValidMoney(rounding.amount)
  const showLines = lines != null && lines.length > 0
  const traceEntries = trace != null
    ? (Object.keys(TRACE_LABELS) as Array<keyof PaymentBreakdownTrace>).filter(k => trace[k] != null && trace[k] !== '')
    : []

  const roundingNature = roundingValid
    ? (isNegative(rounding.amount) ? 'Menor valor cobrado en efectivo' : 'Mayor valor cobrado en efectivo')
    : null

  const content = (
    <>
      {/* Lo que entró realmente: método e importe cobrado como cifra principal. */}
      <div className={styles.hero}>
        <span className={styles.methodIcon} aria-hidden='true'>
          <Icon icon={icon ?? DEFAULT_ICON[kind]} size={18} color='currentColor' />
        </span>
        <div className={styles.heroText}>
          <span className={styles.heroLabel}>
            <span className={styles.methodName}>{methodName}</span>
            <span aria-hidden='true'> · </span>
            <span className={styles.collectedLabel}>Importe cobrado</span>
          </span>
          <span className={styles.collectedValue}><Money value={collected} currency={currency} /></span>
        </div>
      </div>

      <dl className={styles.ledger}>
        <div className={styles.row}>
          <dt>Total de la venta</dt>
          <dd><Money value={saleTotal} currency={currency} /></dd>
        </div>

        {showRounding && (
          <>
            <div className={styles.row} data-kind='adjustment'>
              <dt>
                Ajuste por redondeo
                <Tooltip portal position='top' text={ROUNDING_HINT}>
                  <span className={styles.hint} tabIndex={0} role='img' aria-label={ROUNDING_HINT}>
                    <Icon icon='IconInfo' size={13} color='currentColor' />
                  </span>
                </Tooltip>
              </dt>
              <dd data-sign={roundingValid ? (isNegative(rounding.amount) ? 'deduction' : 'additional') : undefined}>
                <Money value={rounding.amount} currency={currency} signed />
              </dd>
            </div>
            <div className={styles.row} data-kind='result'>
              <dt>Importe cobrado</dt>
              <dd><Money value={collected} currency={currency} /></dd>
            </div>
          </>
        )}
      </dl>

      {showLines && (
        <dl className={styles.ledger} aria-label='Distribución por método de pago'>
          {lines.map(line => (
            <div key={line.key} className={styles.row}>
              <dt>{line.label}</dt>
              <dd><Money value={line.amount} currency={currency} /></dd>
            </div>
          ))}
        </dl>
      )}

      {(received !== undefined || change != null) && (
        <dl className={`${styles.ledger} ${styles.settlement}`}>
          {received !== undefined && (
            <div className={styles.row}>
              <dt>Importe recibido</dt>
              <dd><Money value={received} currency={currency} /></dd>
            </div>
          )}
          {change != null && (
            <div className={styles.row} data-kind='change'>
              <dt>
                Cambio entregado
                {change.reviewRequired === true && <StatusTag tone='review' label='Revisar' size='sm' hideIcon />}
              </dt>
              <dd>
                {!change.applies
                  ? <span className={styles.unavailable}>No aplica</span>
                  : <Money value={change.amount} currency={currency} />}
              </dd>
            </div>
          )}
        </dl>
      )}

      {(traceEntries.length > 0 || roundingNature !== null) && (
        <details className={styles.trace}>
          <summary className={styles.traceSummary}>
            <Icon icon='IconLedgerEntry' size={14} color='currentColor' />
            <Text as='span' size='sm'>Trazabilidad contable</Text>
            <span className={styles.traceChevron} aria-hidden='true'><Icon icon='IconArrowBottom' size={12} color='currentColor' /></span>
          </summary>
          <dl className={styles.traceList}>
            {traceEntries.map(key => (
              <div key={key} className={styles.traceRow}>
                <dt>{TRACE_LABELS[key]}</dt>
                <dd>{trace?.[key]}</dd>
              </div>
            ))}
            {roundingNature !== null && (
              <>
                <div className={styles.traceRow}>
                  <dt>Valor del ajuste</dt>
                  <dd><Money value={rounding?.amount ?? null} currency={currency} signed /></dd>
                </div>
                <div className={styles.traceRow}>
                  <dt>Naturaleza</dt>
                  <dd>{roundingNature}</dd>
                </div>
                {rounding?.note != null && rounding.note !== '' && (
                  <div className={styles.traceRow} data-wide='true'>
                    <dt>Descripción</dt>
                    <dd>{rounding.note}</dd>
                  </div>
                )}
              </>
            )}
          </dl>
        </details>
      )}
    </>
  )

  return (
    <section
      className={[styles.root, className].filter(Boolean).join(' ')}
      aria-labelledby={headingId}
      data-collapsible={collapsible}
      data-open={!collapsible || open}
    >
      {collapsible
        ? (
          <h2 className={styles.heading}>
            <button
              type='button'
              className={styles.header}
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => { setOpen(current => !current) }}
            >
              <span id={headingId} className={styles.title}>Método de pago</span>
              {/* Plegado: método e importe cobrado resumen el bloque sin abrirlo. */}
              <span className={styles.summary} aria-hidden={open}>
                <span className={styles.summaryMethod}>{methodName}</span>
                <strong className={styles.summaryAmount}><Money value={collected} currency={currency} /></strong>
              </span>
              {status != null && <StatusTag tone={status.tone} label={status.label} size='sm' />}
              <span className={styles.chevron} data-open={open} aria-hidden='true'>
                <Icon icon='IconArrowBottom' size={12} color='currentColor' />
              </span>
            </button>
          </h2>
          )
        : (
          <header className={styles.header}>
            <h2 id={headingId} className={styles.title}>Método de pago</h2>
            {status != null && <StatusTag tone={status.tone} label={status.label} size='sm' />}
          </header>
          )}

      {collapsible
        ? (
          <div id={bodyId} className={styles.collapse} data-open={open} inert={!open} aria-hidden={!open}>
            <div className={styles.collapseInner}>
              <div className={styles.collapseBody}>{content}</div>
            </div>
          </div>
          )
        : content}
    </section>
  )
}
