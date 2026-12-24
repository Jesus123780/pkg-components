import React, { useId } from 'react'

import { Button, Icon, Text } from '../../atoms'
import { getGlobalStyle } from '../../../utils'
import styles from './CashRoundingNotice.module.css'
import { formatCheckoutMoney } from './checkout-accounting'

/** Sentido del redondeo de efectivo: DOWN a favor del cliente, UP a favor del comercio. */
export type CashRoundingDirection = 'DOWN' | 'UP'

/** Quién se beneficia de cada sentido: mismo texto en caja y en configuración. */
export const CASH_ROUNDING_BENEFICIARY: Record<CashRoundingDirection, string> = {
  DOWN: 'A favor del cliente',
  UP: 'A favor del comercio'
}

/** Un sentido que el cajero puede elegir para esta venta. */
export interface CashRoundingOptionView {
  direction: CashRoundingDirection
  /** Efectivo a cobrar con este sentido. */
  payable: number
  /** payable − total: negativo a favor del cliente, positivo a favor del comercio. */
  rounding: number
}

/** Contrato estructural (sin depender de pkg-hook): oferta de redondeo de efectivo. */
export interface CashRoundingView {
  /** Explicación completa para el cajero. */
  message: string
  /** Total de la venta (no cambia). */
  total: number
  /** Efectivo a cobrar con el sentido vigente (aceptado o propuesto). */
  payable: number
  /** payable − total: negativo lo absorbe el comercio, positivo lo paga el cliente. */
  rounding: number
  /** Moneda mínima de la caja. */
  unit: number
  /** El cajero ya aceptó el redondeo para esta venta. */
  active: boolean
  /** Sentido vigente; ausente = el del signo de `rounding`. */
  direction?: CashRoundingDirection
  /** Sentidos elegibles en esta venta, el propuesto primero; ausente = solo el vigente. */
  options?: CashRoundingOptionView[]
  /** Acepta el redondeo; sin sentido, el propuesto. */
  accept: (direction?: CashRoundingDirection) => void
  clear: () => void
}

interface CashRoundingNoticeProps {
  rounding: CashRoundingView
  disabled?: boolean
  /** Versión compacta para el pie fijo, junto al botón de cobrar. */
  compact?: boolean
}

/**
 * Sentido vigente de la oferta: el declarado o, en contratos anteriores, el del signo del redondeo.
 * @param rounding Oferta de redondeo.
 * @returns Sentido vigente.
 */
export const cashRoundingDirection = (rounding: Pick<CashRoundingView, 'direction' | 'rounding'>): CashRoundingDirection =>
  rounding.direction ?? (rounding.rounding > 0 ? 'UP' : 'DOWN')

/**
 * Sentidos elegibles, el vigente/propuesto primero. Sin `options` (contrato anterior) solo el vigente.
 * @param rounding Oferta de redondeo.
 * @returns Opciones a mostrar.
 */
export const cashRoundingOptions = (rounding: CashRoundingView): CashRoundingOptionView[] =>
  rounding.options !== undefined && rounding.options.length > 0
    ? rounding.options
    : [{ direction: cashRoundingDirection(rounding), payable: rounding.payable, rounding: rounding.rounding }]

/**
 * Aviso de redondeo de efectivo con consentimiento explícito. La venta no cambia:
 * el cajero elige cobrar el múltiplo inferior (a favor del cliente) o el superior
 * (a favor del comercio) y la diferencia queda registrada como redondeo.
 * @param props Oferta y estado.
 * @returns Aviso o resumen del redondeo aceptado.
 */
export const CashRoundingNotice: React.FC<CashRoundingNoticeProps> = ({ rounding, disabled = false, compact = false }) => {
  const choiceId = useId()
  const difference = formatCheckoutMoney(Math.abs(rounding.rounding))
  const direction = cashRoundingDirection(rounding)
  const options = cashRoundingOptions(rounding)
  const beneficiary = (option: CashRoundingDirection): string => CASH_ROUNDING_BENEFICIARY[option].toLowerCase()

  if (compact) {
    if (rounding.active) return null
    const minimumDifference = Math.min(...options.map(option => Math.abs(option.rounding)))
    const closest = options.filter(option => Math.abs(option.rounding) === minimumDifference)
    const closestDirection = options.length > 1 && closest.length === 1 ? closest[0].direction : undefined

    return (
      <section className={styles.denomination} role='alert' aria-label='Redondeo de efectivo pendiente'>
        <header className={styles.denominationHeader}>
          <span className={styles.warningIcon} aria-hidden='true'>
            <Icon icon='IconWarning' size={16} color='currentColor' />
          </span>
          <div className={styles.denominationCopy}>
            <Text as='h3' size='md' font='semibold'>Ajuste por denominación</Text>
            <Text as='p' size='sm' color='gray-dark' lineHeight='normal'>
              Ajusta el cobro en efectivo a la moneda mínima de <strong>{formatCheckoutMoney(rounding.unit)}</strong>.
            </Text>
          </div>
        </header>
        <div className={styles.optionGrid} role='group' aria-label='Sentido del redondeo'>
          {options.map(option => {
            const id = `${choiceId}-${option.direction}`
            const nearest = option.direction === closestDirection
            // El sentido configurado en el comercio (Configuración → Caja) es el que se resalta;
            // «Más cercano» solo informa cuál se desvía menos del total.
            const proposed = options.length > 1 && option.direction === direction
            const amount = formatCheckoutMoney(option.payable)

            return (
              <Button
                key={option.direction}
                type='button'
                neutral
                padding='var(--spacing-md) var(--spacing-lg)'
                className={styles.optionCard}
                data-nearest={nearest}
                data-proposed={proposed}
                aria-label={`Redondear a ${amount}`}
                aria-describedby={`${id}-beneficiary ${id}-difference${proposed ? ` ${id}-proposed` : ''}${nearest ? ` ${id}-nearest` : ''}`}
                disabled={disabled}
                onClick={() => rounding.accept(option.direction)}
              >
                <span className={styles.optionContent}>
                  <strong className={styles.optionAmount}>{amount}</strong>
                  <span id={`${id}-beneficiary`} className={styles.beneficiary}>{CASH_ROUNDING_BENEFICIARY[option.direction]}</span>
                  <span className={styles.optionDetails}>
                    <span id={`${id}-difference`} className={styles.optionDifference}>
                      {option.rounding < 0 ? '−' : '+'}{formatCheckoutMoney(Math.abs(option.rounding))}
                    </span>
                    {proposed && <span id={`${id}-proposed`} className={styles.proposedBadge} title='Sentido configurado en Configuración → Caja'>Configurado</span>}
                    {nearest && <span id={`${id}-nearest`} className={styles.nearestBadge}>Más cercano</span>}
                  </span>
                </span>
              </Button>
            )
          })}
        </div>
      </section>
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
        {options.length > 1
          ? (
            <>
              <dl className={styles.lines} aria-label='Opciones de redondeo'>
                {options.map(option => (
                  <div key={option.direction}>
                    <dt>{CASH_ROUNDING_BENEFICIARY[option.direction]}</dt>
                    <dd>
                      cobra {formatCheckoutMoney(option.payable)} ({option.rounding < 0 ? '−' : '+'} {formatCheckoutMoney(Math.abs(option.rounding))})
                    </dd>
                  </div>
                ))}
              </dl>
              <p className={styles.hint}>
                Elige el redondeo con los botones junto a Cobrar. La venta queda en {formatCheckoutMoney(rounding.total)} y la diferencia se registra como redondeo de efectivo.
              </p>
            </>
            )
          : (
            <p className={styles.hint}>
              Si redondeas a {formatCheckoutMoney(rounding.payable)} ({beneficiary(direction)}) con el botón junto a Cobrar, la venta queda en {formatCheckoutMoney(rounding.total)} y los {difference} se registran como redondeo de efectivo.
            </p>
            )}
      </section>
    )
  }

  const alternative = options.find(option => option.direction !== direction)
  // El desglose (redondeo y efectivo a cobrar) vive en el resumen del pie; aquí solo el estado y cómo deshacerlo.
  return (
    <section className={styles.applied} aria-label='Redondeo de efectivo aplicado' data-direction={direction}>
      <p className={styles.appliedRow}>
        <span className={styles.appliedLabel}>
          <span className={styles.appliedIcon} aria-hidden='true'><Icon icon='IconSuccess' size={16} color='currentColor' /></span>
          <span>Redondeo aplicado · {beneficiary(direction)}</span>
        </span>
        <strong>{rounding.rounding < 0 ? '−' : '+'} {difference}</strong>
      </p>
      <p className={styles.appliedText} title={`La venta se registra por ${formatCheckoutMoney(rounding.total)}; los ${difference} se registran como redondeo de efectivo.`}>
        El cliente paga <strong>{formatCheckoutMoney(rounding.payable)}</strong> en efectivo.
      </p>
      <div className={styles.actions}>
        {alternative !== undefined && (
          <Button type='button' neutral size='small' className={styles.undo} disabled={disabled} onClick={() => rounding.accept(alternative.direction)}>
            Cambiar a {formatCheckoutMoney(alternative.payable)} ({beneficiary(alternative.direction)})
          </Button>
        )}
        <Button type='button' neutral size='small' className={styles.undo} disabled={disabled} onClick={rounding.clear}>
          Quitar redondeo
        </Button>
      </div>
    </section>
  )
}
