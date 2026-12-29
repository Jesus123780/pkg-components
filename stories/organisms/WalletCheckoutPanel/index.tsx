'use client'

import React, { useEffect, useId, useState } from 'react'

import { formatExactMoney, getCurrencySymbol } from '../../../utils'
import { Button } from '../../atoms/Button'
import { CheckboxCube as Checkbox } from '../../atoms/Checkbox'
import { ImageQRCode } from '../../atoms/QRCode'
import { StatusTag, type StatusTone } from '../../atoms/StatusTag'
import { AmountInput } from '../../molecules/Inputs/AmountInput'
import { InputHooks } from '../../molecules/Inputs/InputHooks/InputHooks'
import styles from './styles.module.css'

/**
 * What the cashier sees while a provider verifies the payment. It never decides that money arrived:
 * - requesting:  the code is being requested;
 * - waiting:     code on screen, nothing received;
 * - unconfirmed: the provider is not answering; the customer may have paid;
 * - reversal:    no confirmation for too long: a refund has to be requested;
 * - reversing:   refund requested, not confirmed yet;
 * - review:      the provider's answer needs a person; there may be a payment;
 * - next:        no live code and there is a balance left;
 * - registering: money complete, the sale is being saved;
 * - unregistered: money complete and the sale could not be saved;
 * - manual:      the store's own fixed code; a person checks the account and confirms.
 */
export type WalletCheckoutPanelState = 'requesting' | 'waiting' | 'unconfirmed' | 'reversal' | 'reversing' | 'review' | 'next' | 'registering' | 'unregistered' | 'manual'

/** Fixed code of the store and its rules. */
export interface WalletManualTerms {
  /** Empty when the store removed its code: the open charge can still be confirmed. */
  holderName: string
  businessName?: string | null
  phone?: string | null
  businessKey?: string | null
  /** A payment below the balance is accepted as an instalment. */
  allowPartial: boolean
  requireReference: boolean
  /** This person may confirm that the money arrived. */
  canConfirm: boolean
}

export interface WalletCheckoutPanelProps {
  state: WalletCheckoutPanelState
  /** Amounts in minor units, as text. */
  totalMinor: string
  receivedMinor: string
  outstandingMinor: string
  /** Part of the sale paid with another method; it is not in the code. */
  otherMinor?: string
  /** Amount of the live code. */
  qrAmountMinor?: string | null
  /** Exact content of the code, as the provider returned it. */
  qrValue?: string | null
  reference: string
  /** Why the sale could not be saved or the charge needs attention. */
  problem?: string | null
  /** Result of the last action, when it failed. */
  error?: string
  /** Test environment: no real money moves. */
  test?: boolean
  busy?: boolean
  /** False without an open drawer: the paid sale cannot be registered yet. */
  canRegister?: boolean
  onRefresh: () => void
  /** Another code for the balance; empty amount: all of it. */
  onNextQr: (amount: string) => void
  /** Stop waiting for the code to charge in another way. */
  onRelease: (reason: string) => void
  /** Only for `manual`. */
  manual?: WalletManualTerms | null
  /** The cashier saw the money in the store's account. `received` in pesos with two decimals. */
  onConfirm?: (payment: { received: string, reference: string }) => Promise<boolean>
  /** Show the code and the amount on the customer's screen. */
  onShowCustomer?: () => void
  /** Save the sale again; the money is already in. */
  onRetrySale: () => void
}

const COPY: Record<WalletCheckoutPanelState, { tone: StatusTone, label: string, text: string }> = {
  requesting: { tone: 'progress', label: 'Generando QR', text: 'Pidiendo el código a Nequi…' },
  waiting: { tone: 'pending', label: 'Esperando el pago', text: 'El cliente lo escanea desde Nequi. La venta se registra sola cuando Nequi confirme.' },
  unconfirmed: { tone: 'review', label: 'Sin respuesta de Nequi', text: 'El cliente pudo haber pagado. No cobres otra vez ni entregues todavía: seguimos consultando.' },
  reversal: { tone: 'review', label: 'Pago sin confirmar', text: 'Nequi no confirma este pago. Quien aprueba finanzas debe pedir el reverso en Finanzas, Cobros con QR.' },
  reversing: { tone: 'review', label: 'Reverso en curso', text: 'Se pidió devolver este pago y Nequi aún no lo confirma. No lo des por devuelto.' },
  review: { tone: 'review', label: 'Por revisar', text: 'La respuesta de Nequi necesita revisión y el cliente pudo haber pagado. No cobres otra vez: se resuelve en Finanzas, Cobros con QR.' },
  next: { tone: 'pending', label: 'Falta saldo', text: 'Genera otro QR por el saldo o por un abono.' },
  registering: { tone: 'progress', label: 'Registrando la venta', text: 'El dinero está completo. Falta guardar la venta.' },
  manual: { tone: 'pending', label: 'Por comprobar', text: 'El cliente escanea y escribe el valor. Confirma cuando veas el ingreso en la cuenta de Nequi del comercio, no en un pantallazo.' },
  unregistered: { tone: 'failed', label: 'Venta sin registrar', text: 'El dinero ya entró y está guardado, pero la venta no se registró. No vuelvas a cobrar.' }
}
const RELEASABLE: ReadonlySet<WalletCheckoutPanelState> = new Set<WalletCheckoutPanelState>(['waiting', 'unconfirmed', 'reversal', 'review', 'next', 'manual'])
const REASON_MIN = 5
const money = (minor: string): string => formatExactMoney(/^\d+$/.test(minor) ? BigInt(minor) : null)

const asPesos = (minor: string): string => minor.replace(/^(\d+)(\d{2})$/, '$1.$2').replace(/\.00$/, '')
/** «45800», «45800.5» → «45800.00», «45800.50»; empty when it is not an amount. */
const exactPesos = (value: string): string => {
  const [, whole, cents = ''] = /^(\d{1,12})(?:[.,](\d{0,2}))?$/.exec(value.trim()) ?? []

  return whole === undefined ? '' : `${whole}.${cents.padEnd(2, '0')}`
}
const minorOf = (pesos: string): bigint => BigInt(pesos === '' ? '0' : pesos.replace('.', ''))

/** What the person saw in the store's account. Nothing is prefilled as received: the reference and the check are theirs. */
export const WalletManualConfirmation: React.FC<{ terms: WalletManualTerms, outstandingMinor: string, busy: boolean, onConfirm: WalletCheckoutPanelProps['onConfirm'] }> = ({ terms, outstandingMinor, busy, onConfirm }) => {
  const [received, setReceived] = useState(asPesos(outstandingMinor))
  const [reference, setReference] = useState('')
  const [seen, setSeen] = useState(false)
  const exact = exactPesos(received)
  const difference = minorOf(exact) - BigInt(outstandingMinor)
  const ready = exact !== '' && minorOf(exact) > BigInt(0) && seen && (reference.trim() !== '' || !terms.requireReference)

  return (
    <form className={styles.confirm} onSubmit={event => { event.preventDefault(); if (ready && !busy) void onConfirm?.({ received: exact, reference: reference.trim() }) }}>
      <AmountInput
        allowDecimals allowNegativeValue={false} aria-label='Valor que llegó a Nequi' decimalScale={2} decimalsLimit={2} density='compact' disabled={busy} label='Valor que llegó a Nequi' name='walletReceived'
        onValueChange={value => { setReceived(value === undefined || value === null ? '' : String(value)) }} prefix={getCurrencySymbol()} value={received}
      />
      <InputHooks density='compact' disabled={busy} maxLength={60} name='walletReference' onChange={event => { setReference(event.target.value) }} title={terms.requireReference ? 'Referencia del movimiento en Nequi' : 'Referencia del movimiento (opcional)'} value={reference} />
      {exact !== '' && difference < BigInt(0) && <p className={styles.text}>{terms.allowPartial ? `Quedará como abono. Faltarán ${money(String(-difference))}.` : 'Este comercio no recibe abonos: devuelve el pago desde Nequi y pide el valor completo.'}</p>}
      {difference > BigInt(0) && <p className={styles.problem}>Llegaron {money(String(difference))} de más. La venta se registra por su valor y la diferencia queda por devolver.</p>}
      <Checkbox checked={seen} disabled={busy} id='walletSeen' label='Vi este ingreso en la cuenta de Nequi del comercio' name='walletSeen' onChange={() => { setSeen(current => !current) }} />
      <div className={styles.actions}><Button disabled={!ready || busy} loading={busy} primary type='submit'>Confirmar pago</Button></div>
    </form>
  )
}

/** Charge with a provider-verified QR: code, amounts, state and what can be done next. */
export const WalletCheckoutPanel: React.FC<WalletCheckoutPanelProps> = ({
  state, totalMinor, otherMinor = '0', receivedMinor, outstandingMinor, qrAmountMinor = null, qrValue = null, reference, problem = null, error = '', test = false, busy = false, canRegister = true,
  manual = null, onRefresh, onNextQr, onRelease, onRetrySale, onConfirm, onShowCustomer
}) => {
  const titleId = useId()
  const [amount, setAmount] = useState('')
  const [releasing, setReleasing] = useState(false)
  const [reason, setReason] = useState('')
  // Lo que se iba a soltar ya es otra cosa: se vuelve a preguntar.
  useEffect(() => { setReleasing(false); setReason('') }, [state])
  useEffect(() => { setAmount('') }, [receivedMinor])
  const copy = COPY[state]
  const received = receivedMinor !== '0'
  // Con Nequi respondiendo basta confirmar; sin respuesta se deja constancia de quién asume cobrar de otra forma.
  const needsReason = state === 'unconfirmed' || state === 'reversal'
  const paidInFull = state === 'registering' || state === 'unregistered'

  return (
    <section aria-busy={busy} aria-labelledby={titleId} className={styles.panel}>
      <header className={styles.header}>
        <h3 className={styles.title} id={titleId}>Cobro con Nequi</h3>
        <span role='status'><StatusTag label={copy.label} tone={copy.tone} /></span>
      </header>
      {test && <p className={styles.test}>Ambiente de pruebas: no se mueve dinero real.</p>}

      {(state === 'waiting' || state === 'manual') && qrValue !== null && (
        <figure className={styles.code}>
          <div className={styles.qr}><ImageQRCode level='M' marginSize={2} size={232} value={qrValue} /></div>
          <figcaption className={styles.amount}>{money(state === 'manual' ? outstandingMinor : qrAmountMinor ?? outstandingMinor)}</figcaption>
        </figure>
      )}

      {(state === 'manual' || state === 'waiting') && onShowCustomer !== undefined && <div className={styles.actions}><Button onClick={onShowCustomer}>Mostrar al cliente</Button></div>}
      <p className={styles.text}>{copy.text}</p>
      <div role='status'>{problem !== null && problem !== '' && <p className={styles.problem}>{problem}</p>}</div>

      <dl className={styles.facts}>
        <div><dt>{otherMinor === '0' ? 'Total a cobrar' : 'Con Nequi'}</dt><dd>{money(totalMinor)}</dd></div>
        {otherMinor !== '0' && <div><dt>Con el otro medio</dt><dd>{money(otherMinor)}</dd></div>}
        {received && <div><dt>{paidInFull ? 'Recibido' : 'Abono recibido'}</dt><dd>{money(receivedMinor)}</dd></div>}
        {received && !paidInFull && <div><dt>Falta</dt><dd>{money(outstandingMinor)}</dd></div>}
        {state === 'manual' && manual !== null && <>
          {(manual.businessName ?? manual.holderName) !== '' && <div><dt>Recibe</dt><dd>{manual.businessName ?? manual.holderName}</dd></div>}
          {Boolean(manual.phone) && <div><dt>Número Nequi</dt><dd>{manual.phone}</dd></div>}
          {Boolean(manual.businessKey) && <div><dt>Llave</dt><dd>{manual.businessKey}</dd></div>}
        </>}
        <div><dt>{state === 'manual' ? 'Venta' : 'Referencia'}</dt><dd>{reference}</dd></div>
      </dl>

      {state === 'next' && (
        <AmountInput
          allowDecimals allowNegativeValue={false} aria-label='Valor del QR' decimalScale={2} decimalsLimit={2} density='compact' disabled={busy} label='Valor del QR (vacío: todo el saldo)' name='walletQrAmount'
          onValueChange={value => { setAmount(value === undefined || value === null ? '' : String(value)) }} prefix={getCurrencySymbol()} value={amount}
        />
      )}
      {/* Oculto, no desmontado: «Seguir esperando» conserva lo que ya se escribió. */}
      {state === 'manual' && manual !== null && <div hidden={releasing}>{manual.canConfirm
        ? <WalletManualConfirmation busy={busy} key={receivedMinor} onConfirm={onConfirm} outstandingMinor={outstandingMinor} terms={manual} />
        : <p className={styles.problem}>En este comercio confirma los pagos quien aprueba finanzas. Pídele que lo haga desde Finanzas, Cobros con QR.</p>}</div>}
      {error !== '' && <p className={styles.problem} role='alert'>{error}</p>}

      {releasing
        ? (
          <div aria-label='Cobrar de otra forma' className={styles.release} role='group'>
            <p className={styles.text}>
              {received ? 'El abono recibido quedará por devolver o revisar. ' : ''}{state === 'manual' ? 'Comprueba antes en Nequi que el cliente no haya pagado. ¿Cobrar de otra forma?' : 'El QR no se puede anular: si alguien lo paga después, quedará por revisar. ¿Dejar de esperarlo?'}
            </p>
            {needsReason && (
              <InputHooks density='compact' disabled={busy} maxLength={300} name='walletReleaseReason' onChange={event => { setReason(event.target.value) }} title='Por qué se cobra de otra forma' value={reason} />
            )}
            <div className={styles.actions}>
              <Button disabled={busy || (needsReason && reason.trim().length < REASON_MIN)} onClick={() => { setReleasing(false); onRelease(reason.trim()) }} primary>Sí, dejar de esperar</Button>
              <Button disabled={busy} onClick={() => { setReleasing(false) }}>Seguir esperando</Button>
            </div>
          </div>
          )
        : (
          <div className={styles.actions}>
            {state === 'next' && <Button disabled={busy} loading={busy} onClick={() => { onNextQr(amount) }} primary>Generar QR</Button>}
            {state === 'unregistered' && <Button disabled={busy || !canRegister} loading={busy} onClick={onRetrySale} primary>Registrar la venta</Button>}
            {['waiting', 'unconfirmed', 'reversal', 'reversing'].includes(state) && <Button disabled={busy} loading={busy} onClick={onRefresh}>Consultar ahora</Button>}
            {RELEASABLE.has(state) && <Button disabled={busy} onClick={() => { setReason(''); setReleasing(true) }}>Cobrar de otra forma</Button>}
          </div>
          )}
    </section>
  )
}

WalletCheckoutPanel.displayName = 'WalletCheckoutPanel'
