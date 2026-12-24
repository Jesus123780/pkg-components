import React from 'react'
import type { CashCheckoutView } from './CashPaymentFields'
import { formatCheckoutMoney, type CheckoutAccounting, type CheckoutTaxLine } from './checkout-accounting'
import styles from './AsideSales.module.css'

/** Línea compacta del impuesto: "Incluye INC 8%" / "+ Impuestos". */
const checkoutTaxLabel = (tax: CheckoutTaxLine): string =>
  tax.included ? `Incluye ${tax.label}` : `+ ${tax.label.charAt(0).toUpperCase()}${tax.label.slice(1)}`

/** Display only: all amounts come from the checkout hook, never from UI arithmetic. */
export function CheckoutAccountingSummary ({ checkout, accounting }: {
  checkout?: CashCheckoutView
  accounting?: CheckoutAccounting
}) {
  if (!checkout?.hasItems || !checkout.amountsValid) return null
  const hasDiscount = accounting && accounting.discount > 0
  const cash = checkout.kind === 'cash' && checkout.total > 0
  const received = checkout.received !== null && Number.isFinite(checkout.received)
  const money = formatCheckoutMoney
  // Redondeo aceptado: el vuelto se calcula sobre lo que se cobra en efectivo, no sobre el total.
  const rounding = cash && (checkout.rounding ?? 0) !== 0 ? checkout.rounding ?? 0 : 0
  const payable = rounding !== 0 ? checkout.payable ?? checkout.total : checkout.total
  return <dl className={styles.accounting} aria-label='Resumen contable de la venta'>
    {hasDiscount && <><div><dt>Subtotal bruto</dt><dd>{money(accounting.gross)}</dd></div>
      <div><dt>Descuento</dt><dd>− {money(accounting.discount)}</dd></div></>}
    <div><dt>Mercancía neta</dt><dd>{money(checkout.subtotal)}</dd></div>
    {accounting?.tax != null && accounting.tax.amount > 0 && <div data-tax={accounting.tax.included ? 'included' : 'added'}><dt>{checkoutTaxLabel(accounting.tax)}</dt><dd>{money(accounting.tax.amount)}</dd></div>}
    {accounting?.tax != null && accounting.tax.amount > 0 && !accounting.tax.included && (accounting.tax.alsoIncluded ?? 0) > 0 && <div data-tax='also-included'><dt>Incluye además impuestos</dt><dd>{money(accounting.tax.alsoIncluded ?? 0)}</dd></div>}
    {accounting?.tax != null && accounting.tax.amount > 0 && (accounting.tax.breakdown?.length ?? 0) > 1 && accounting.tax.breakdown!.map(row => (
      <div key={row.label} data-tax='rate' className={styles.accountingDetail}><dt>{row.label}</dt><dd>{money(row.amount)}</dd></div>
    ))}
    {accounting?.tax?.borne != null && accounting.tax.borne > 0 && <div data-tax='borne'><dt>Impuesto a cargo del comercio (cortesía)</dt><dd>{money(accounting.tax.borne)}</dd></div>}
    {checkout.delivery > 0 && <div><dt>Domicilio cobrado en POS</dt><dd>{money(checkout.delivery)}</dd></div>}
    {/* «A cobrar en efectivo» es la cifra grande del pie (AsideSales); aquí solo el ajuste. */}
    {rounding !== 0 && <div data-rounding={rounding < 0 ? 'customer' : 'store'}><dt>Redondeo de efectivo</dt><dd>{rounding < 0 ? '−' : '+'} {money(Math.abs(rounding))}</dd></div>}
    {/* Sin guiones: «Sin ingresar» o «Pago exacto» dicen el estado real del efectivo. */}
    {cash && <><div><dt>Efectivo recibido</dt><dd>{received ? money(checkout.received!) : 'Sin ingresar'}</dd></div>
      {received && <div><dt>{checkout.missing > 0 ? 'Faltante por recibir' : 'Vuelto'}</dt><dd>{checkout.missing > 0 ? money(checkout.missing) : checkout.received! >= payable ? (checkout.change === 0 ? 'Pago exacto · Sin vuelto' : money(checkout.change)) : 'Revisa el monto'}</dd></div>}</>}
    {(accounting?.notes ?? []).map(note => (
      <div key={note} data-note='fiscal' className={styles.accountingNote}><dt>Nota fiscal</dt><dd>{note}</dd></div>
    ))}
  </dl>
}
