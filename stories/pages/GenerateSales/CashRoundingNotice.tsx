import React from 'react'

import { Button, Icon } from '../../atoms'
import { getGlobalStyle } from '../../../utils'
import styles from './CashRoundingNotice.module.css'
import { formatCheckoutMoney } from './checkout-accounting'

/** Contrato estructural (sin depender de pkg-hook): oferta de redondeo de efectivo. */
export interface CashRoundingView {
  /** Explicación completa para el cajero. */
  message: string
  /** Total de la venta (no cambia). */
  total: number
  /** Efectivo a cobrar si se acepta. */
  payable: number
  /** payable − total (negativo): lo que absorbe el comercio. */
  rounding: number
  /** Moneda mínima de la caja. */
  unit: number
  /** El cajero ya aceptó el redondeo para esta venta. */
  active: boolean
  accept: () => void
  clear: () => void
}

interface CashRoundingNoticeProps {
  rounding: CashRoundingView
  disabled?: boolean
  /** Versión de una línea para el pie fijo: siempre visible junto al botón de cobrar. */
  compact?: boolean
}

/**
 * Aviso de redondeo de efectivo con consentimiento explícito. La venta no cambia:
 * solo se cobra menos efectivo y la diferencia queda registrada como redondeo.
 * @param props Oferta y estado.
 * @returns Aviso o resumen del redondeo aceptado.
 */
export const CashRoundingNotice: React.FC<CashRoundingNoticeProps> = ({ rounding, disabled = false, compact = false }) => {
  const absorbed = formatCheckoutMoney(Math.abs(rounding.rounding))

  if (compact) {
    if (rounding.active) return null
    return (
      <div className={styles.compact} role='alert' aria-label='Redondeo de efectivo pendiente'>
        <span>
          {formatCheckoutMoney(rounding.total)} no se puede pagar exacto en efectivo (moneda mínima {formatCheckoutMoney(rounding.unit)}).
        </span>
        <Button primary padding='6px 12px' disabled={disabled} onClick={rounding.accept}>
          Redondear a {formatCheckoutMoney(rounding.payable)}
        </Button>
      </div>
    )
  }

  if (!rounding.active) {
    return (
      <section className={styles.notice} aria-label='Redondeo de efectivo'>
        <p className={styles.title}>
          <Icon icon='IconInfo' size={16} color={getGlobalStyle('--color-feedback-warning-dark')} />
          No se puede pagar exacto en efectivo
        </p>
        <p className={styles.text}>{rounding.message}</p>
        <p className={styles.hint}>
          Si redondeas a {formatCheckoutMoney(rounding.payable)} con el botón junto a Cobrar, la venta queda en {formatCheckoutMoney(rounding.total)} y los {absorbed} se registran como redondeo de efectivo.
        </p>
      </section>
    )
  }

  // El desglose (redondeo y efectivo a cobrar) vive en el resumen del pie; aquí solo el estado y cómo deshacerlo.
  return (
    <section className={styles.applied} aria-label='Redondeo de efectivo aplicado'>
      <p className={styles.appliedRow}>
        <span>Redondeo aplicado</span>
        <strong>− {absorbed}</strong>
      </p>
      <p className={styles.appliedText} title={`La venta se registra por ${formatCheckoutMoney(rounding.total)}; los ${absorbed} se registran como redondeo de efectivo.`}>
        El cliente paga <strong>{formatCheckoutMoney(rounding.payable)}</strong> en efectivo.
      </p>
      <button type='button' className={styles.undo} disabled={disabled} onClick={rounding.clear}>
        Quitar redondeo
      </button>
    </section>
  )
}
