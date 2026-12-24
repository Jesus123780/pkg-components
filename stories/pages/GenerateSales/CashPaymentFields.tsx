import React, { useId, useState } from 'react'

import { AmountInput } from '../../molecules'
import styles from './CashPaymentFields.module.css'
import { getGlobalStyle } from '../../../helpers'
import { Icon } from '../../atoms'
import { numberFormat } from '../../../utils'
import { getCurrencySymbol, getNumberCurrency, getNumberSeparators, isNumberCurrency, type NumberCurrency } from '../../../utils/numberLocale'

// Structural UI contract: no dependency between pkg-components and pkg-hook.
export interface CashCheckoutView {
  kind: 'cash' | 'non-cash' | 'unknown'
  receivedMode?: 'manual' | 'exact'
  receivedText: string
  subtotal: number
  delivery: number
  /** Propina voluntaria incluida en el total (opcional: consumidores antiguos no la envían). */
  tip?: number
  total: number
  received: number | null
  /** Efectivo físico a cobrar (igual a total salvo redondeo aceptado). */
  payable?: number
  /** payable − total: negativo a favor del cliente, positivo a favor del comercio. */
  rounding?: number
  change: number
  missing: number
  canSubmit: boolean
  message: string
  hasItems: boolean
  amountsValid: boolean
  integrityDebug?: string
}

/** Solo visual: sigue el formato numérico y la moneda de la tienda. */
const moneyFormatter = {
  format: (value: number): string => String(numberFormat(value, { style: 'currency', minimumFractionDigits: 2, maximumFractionDigits: 2 }))
}

const inputFormatter = new Intl.NumberFormat('es-CO', {
  useGrouping: false,
  maximumFractionDigits: 2
})

/** The hook receives ungrouped es-CO text, never formatted currency. */
const toReceivedText = (value: number): string => inputFormatter.format(value)

const shortMoney = {
  format: (value: number): string => String(numberFormat(value, { style: 'currency', minimumFractionDigits: 0, maximumFractionDigits: 0 }))
}

/**
 * Billetes y monedas por moneda (unidades mayores), del menor al mayor. Una moneda sin tabla no
 * recibe sugerencias: nunca se proponen denominaciones de otra moneda (F-04).
 */
export const CASH_DENOMINATIONS: Readonly<Record<NumberCurrency, readonly number[]>> = Object.freeze({
  COP: [1000, 2000, 5000, 10000, 20000, 50000, 100000],
  USD: [1, 5, 10, 20, 50, 100],
  EUR: [1, 2, 5, 10, 20, 50, 100, 200],
  MXN: [10, 20, 50, 100, 200, 500, 1000],
  PEN: [1, 2, 5, 10, 20, 50, 100, 200]
})

/**
 * Montos de efectivo probables por encima del total: el total redondeado hacia arriba a cada
 * denominación de la moneda activa, sin repetidos, máximo `limit`. Aritmética en centavos enteros.
 * @param total total a cobrar (unidades mayores)
 * @param limit máximo de sugerencias
 * @param currency moneda; por defecto la global (`setNumberCurrency`)
 */
export const suggestCashAmounts = (total: number, limit = 3, currency: string = getNumberCurrency()): number[] => {
  if (!Number.isFinite(total) || total <= 0) return []
  const steps = isNumberCurrency(currency) ? CASH_DENOMINATIONS[currency] : []
  const totalCents = Math.round(total * 100)
  const values = new Set<number>()
  for (const step of steps) {
    const stepCents = Math.round(step * 100)
    const rounded = Math.ceil(totalCents / stepCents) * stepCents
    if (rounded > totalCents) values.add(rounded / 100)
  }
  return Array.from(values).sort((a, b) => a - b).slice(0, limit)
}

export const CashPaymentFields = ({
  checkout,
  onReceivedChange,
  disabled = false,
  tabIndex,
  compact = false
}: {
  checkout: CashCheckoutView
  onReceivedChange: (value: string, mode?: 'manual' | 'exact') => void
  disabled?: boolean
  tabIndex?: number
  compact?: boolean
}) => {
  const id = useId()
  const showCash = checkout.kind === 'cash' && checkout.hasItems && checkout.amountsValid && checkout.total > 0
  const editable = showCash && !disabled
  const exact = checkout.receivedMode === 'exact'

  // AmountInput preserves its internal formatted draft after typing. Remount
  // only for external changes (another checkout panel, reset, exact payment),
  // not for the keystrokes that this input itself emitted. This keeps the caret.
  const [inputSync, setInputSync] = useState({ value: checkout.receivedText, revision: 0 })
  if (inputSync.value !== checkout.receivedText) {
    setInputSync({ value: checkout.receivedText, revision: inputSync.revision + 1 })
  }

  const emitReceived = (next: string, mode: 'manual' | 'exact' = 'manual'): void => {
    if (!editable) return
    setInputSync(previous => ({
      value: next,
      revision: previous.revision + (mode === 'exact' ? 1 : 0)
    }))
    onReceivedChange(next, mode)
  }

  /** Efectivo a cobrar: el total, o lo redondeado si el cajero aceptó el redondeo. */
  const rounded = (checkout.rounding ?? 0) !== 0
  const due = rounded ? checkout.payable ?? checkout.total : checkout.total

  if (compact && !showCash) return null
  return (
    <section className={styles.panel} aria-label='Importes del cobro'>
      {!compact && checkout.delivery > 0 && (
        <>
          <div className={styles.line}>
            <span>Neto de mercancía</span>
            <span>{moneyFormatter.format(checkout.subtotal)}</span>
          </div>
          <div className={styles.line}>
            <span>Domicilio cobrado en POS</span>
            <span>{moneyFormatter.format(checkout.delivery)}</span>
          </div>
        </>
      )}
      {!compact && rounded && checkout.amountsValid && (
        <>
          <div className={styles.line}>
            <span>Total de la venta</span>
            <span>{moneyFormatter.format(checkout.total)}</span>
          </div>
          <div className={styles.line}>
            <span>Redondeo de efectivo</span>
            <span>{(checkout.rounding ?? 0) < 0 ? '−' : '+'} {moneyFormatter.format(Math.abs(checkout.rounding ?? 0))}</span>
          </div>
        </>
      )}
      {!compact && <div className={styles.line}>
        <strong>{rounded ? 'A cobrar en efectivo' : 'Total a cobrar en POS'}</strong>
        <strong>{checkout.amountsValid ? moneyFormatter.format(due) : '—'}</strong>
      </div>}
      {showCash && (
        <>
          <div className={styles.header}>
            <label className={styles.label} htmlFor={id}>Efectivo recibido</label>
            {compact && (
              <span className={styles.due}>
                {rounded
                  ? <>A cobrar <strong>{moneyFormatter.format(checkout.payable ?? checkout.total)}</strong></>
                  : <>Total <strong>{moneyFormatter.format(checkout.total)}</strong></>}
              </span>
            )}
          </div>
          <div className={`${styles.inputField} ${checkout.missing > 0 ? styles.inputMissing : ''}`}>
            <AmountInput
              key={inputSync.revision}
              id={id}
              name='cashReceived'
              autoComplete='off'
                            prefix={getCurrencySymbol()}
              allowDecimals
              allowNegativeValue={false}
              decimalsLimit={2}
              decimalScale={2}
              formatValueOnBlur={false}
              tabIndex={tabIndex}
              // receivedText es es-CO sin miles (contrato del hook): solo se adapta el decimal al formato activo.
              value={checkout.receivedText?.replace(',', getNumberSeparators().decimal)}
              disabled={!editable}
              aria-describedby={`${id}-status`}
              aria-invalid={Boolean(checkout.receivedText && checkout.received === null) || checkout.missing > 0}
              maxLength={24}
              onValueChange={(value, _name, details) => {
                if (!editable) return
                // The component emits a number during typing/abbreviations;
                // details.float is also numeric when blur emits a string.
                const numeric = details?.float ?? (typeof value === 'number' ? value : null)
                emitReceived(typeof numeric === 'number' && Number.isFinite(numeric) && numeric >= 0
                  ? toReceivedText(numeric)
                  : '')
              }}
              onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
            />
          </div>
          <div className={styles.quick} role='group' aria-label='Montos rápidos'>
            <button
              type='button'
              aria-pressed={exact}
              className={`${styles.chip} ${styles.chipExact} ${exact ? styles.chipActive : ''}`}
              tabIndex={tabIndex}
              disabled={!editable}
              title={rounded ? 'Recibir exactamente lo que se cobra' : 'Recibir exactamente el total'}
              onClick={() => emitReceived(toReceivedText(checkout.payable ?? checkout.total), 'exact')}
            >
              <Icon
                icon='IconExactPayment'
                size={16}
                color={getGlobalStyle(exact ? '--color-icons-success' : '--color-icons-primary')}
              />
              Pago exacto
            </button>
            {suggestCashAmounts(checkout.payable ?? checkout.total).map(amount => {
              const active = !exact && checkout.received === amount
              return (
                <button
                  key={amount}
                  type='button'
                  aria-pressed={active}
                  className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                  tabIndex={tabIndex}
                  disabled={!editable}
                  title={`Recibir ${shortMoney.format(amount)}`}
                  onClick={() => emitReceived(toReceivedText(amount), 'manual')}
                >
                  {shortMoney.format(amount)}
                </button>
              )
            })}
          </div>
        </>
      )}
      {(() => {
        const notApplicable = checkout.kind === 'non-cash'
        // Con redondeo aceptado se cobra `payable` (distinto del total): el vuelto se mide contra eso.
        const ready = checkout.kind === 'cash' && checkout.amountsValid && checkout.received !== null &&
          checkout.missing === 0 && checkout.received >= due
        const tone = notApplicable ? styles.resultMuted : checkout.missing > 0 ? styles.resultMissing : ready ? styles.resultReady : styles.resultMuted
        // Estados explícitos en vez de «—»: sin ingresar, falta, pago exacto, vuelto o monto por revisar.
        const exactChange = ready && checkout.change === 0
        const label = checkout.missing > 0 ? 'Faltan' : exactChange ? 'Pago exacto' : 'Vuelto'
        const value = notApplicable
          ? 'No aplica'
          : checkout.missing > 0
            ? moneyFormatter.format(checkout.missing)
            : exactChange
              ? 'Sin vuelto'
              : ready
                ? moneyFormatter.format(checkout.change)
                : checkout.received === null ? 'Ingresa el efectivo' : 'Revisa el monto'
        const pending = !notApplicable && !ready && checkout.missing === 0
        return (
          <div className={`${styles.result} ${tone}`} data-state={notApplicable ? 'na' : checkout.missing > 0 ? 'missing' : exactChange ? 'exact' : ready ? 'change' : 'pending'}>
            <span className={styles.resultLabel}>{label}</span>
            <output className={`${styles.resultValue} ${pending ? styles.resultPending : ''}`}>{value}</output>
          </div>
        )
      })()}
      <div id={`${id}-status`} aria-live='polite' className={styles.status}>
        {checkout.missing > 0
          ? `Faltan ${moneyFormatter.format(checkout.missing)} para completar el pago`
          : exact
            ? `Pago exacto activo: se ajusta ${rounded ? 'a lo que se cobra' : 'al total'}. Edita el efectivo para salir de este modo.`
            : compact ? '' : checkout.message}
      </div>
      {checkout.integrityDebug && (
        <details className={styles.diagnostics}>
          <summary>Ver diagnóstico financiero</summary>
          <p>Selecciona y copia el JSON para soporte. No contiene datos del cliente.</p>
          <textarea
            aria-label='Diagnóstico financiero del carrito'
            value={checkout.integrityDebug}
            readOnly
            rows={6}
            onFocus={event => event.currentTarget.select()}
          />
        </details>
      )}
    </section>
  )
}
