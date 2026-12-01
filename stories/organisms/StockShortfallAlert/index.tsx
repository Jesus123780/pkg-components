'use client'

import React from 'react'

import styles from './styles.module.css'

export interface StockShortfallView {
  pId: string
  /** Rejected unit: a cart line (default) or an extra inside a line (pId = exPid). */
  unitType?: 'PRODUCT' | 'EXTRA'
  /** Real name of the unit from the server; preferred over `productName`. */
  name?: string | null
  requested: number
  available: number
  reserved: number
  onHand: number | null
  message: string
}

export interface StockShortfallAlertProps {
  shortfall: StockShortfallView | null | undefined
  /** Name of the cart line (falls back to "este producto"). */
  productName?: string | null
  /** Sets the line to `available` (0 removes it). Never offered for an extra. */
  onAdjust?: () => void
  onDismiss: () => void
}

/**
 * Persistent POS warning for a sale rejected by stock: breakdown (existencias / reservadas /
 * disponibles) and one-click fix. Stays until the user adjusts or closes it (never auto-hides).
 * @param root0 - Props.
 * @returns Alert or null.
 */
export const StockShortfallAlert: React.FC<StockShortfallAlertProps> = ({ shortfall, productName, onAdjust, onDismiss }) => {
  if (shortfall == null) return null
  const isExtra = shortfall.unitType === 'EXTRA'
  const name = [shortfall.name, productName].find((value): value is string => value != null && value.trim() !== '') ?? (isExtra ? 'este complemento' : 'este producto')
  const parts = [
    shortfall.onHand !== null ? `Existencias ${shortfall.onHand}` : null,
    `Reservadas ${shortfall.reserved}`,
    `Disponibles ${shortfall.available}`
  ].filter(Boolean)

  return (
    <div className={styles.alert} role='alert' aria-live='assertive'>
      <div className={styles.body}>
        <strong className={styles.title}>Stock insuficiente: {name}</strong>
        <p className={styles.text}>Pediste {shortfall.requested}; {shortfall.available === 0 ? 'no queda ninguna disponible' : `solo se pueden vender ${shortfall.available}`}.</p>
        <p className={styles.breakdown}>{parts.join(' · ')}</p>
        {isExtra && <p className={styles.text}>Revisa los complementos de los productos del pedido.</p>}
      </div>
      <div className={styles.actions}>
        {onAdjust != null && !isExtra && (
          <button className={styles.primary} type='button' onClick={onAdjust}>
            {shortfall.available > 0 ? `Ajustar a ${shortfall.available}` : 'Quitar del carrito'}
          </button>
        )}
        <button className={styles.ghost} type='button' onClick={onDismiss}>Cerrar</button>
      </div>
    </div>
  )
}
