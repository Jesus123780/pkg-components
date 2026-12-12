'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { formatNumber } from '../../../utils/numberLocale'
import { Icon } from '../../atoms/Icon'
import { QuantityButton } from '../../molecules/QuantityButton'
import styles from './styles.module.css'

/**
 * Unidades de inventario: entero sin separador de miles. En es-CO el separador es un punto
 * («6.990») y se lee como si fuera un decimal.
 * @param value - Cantidad de unidades.
 * @returns Texto sin agrupar.
 */
const formatUnits = (value: number): string => formatNumber(Math.trunc(value), { useGrouping: false, maximumFractionDigits: 0 })

/** Tope de un stock que viaja como GraphQL Int (32 bits con signo). */
export const STOCK_ENTRY_MAX = 2_147_483_647

export interface StockEntryPanelProps {
  /** Existencias confirmadas por el backend. */
  currentStock: number
  /**
   * Registra la entrada de `units` unidades. Resolver `false` indica que no se
   * aplicó (el panel conserva la cantidad para reintentar).
   */
  onConfirm: (units: number) => Promise<boolean | void> | boolean | void
  /** Hay una entrada en curso (deshabilita todo y muestra progreso). */
  loading?: boolean
  disabled?: boolean
  /** Stock máximo admitido tras la entrada. */
  maxStock?: number
  /** Nota bajo el stock actual. */
  note?: string
}

/**
 * Unidades que se pueden agregar sin superar el máximo.
 * @param currentStock - Existencias actuales.
 * @param maxStock - Stock máximo admitido.
 * @returns Entero ≥ 0.
 */
export const maxEntryUnits = (currentStock: number, maxStock: number = STOCK_ENTRY_MAX): number => {
  const current = Number.isFinite(currentStock) ? Math.max(0, Math.trunc(currentStock)) : 0
  return Math.max(0, Math.trunc(maxStock) - current)
}

/**
 * Normaliza la cantidad a agregar: entero entre 0 y lo que cabe.
 * @param units - Valor escrito o calculado.
 * @param currentStock - Existencias actuales.
 * @param maxStock - Stock máximo admitido.
 * @returns Unidades válidas.
 */
export const clampEntryUnits = (units: number, currentStock: number, maxStock: number = STOCK_ENTRY_MAX): number => {
  if (!Number.isFinite(units)) return 0
  return Math.min(maxEntryUnits(currentStock, maxStock), Math.max(0, Math.trunc(units)))
}

/**
 * Texto del botón de confirmación.
 * @param units - Unidades a agregar.
 * @param loading - Entrada en curso.
 * @returns Etiqueta.
 */
export const entryActionLabel = (units: number, loading = false): string => {
  if (loading) return 'Registrando entrada…'
  if (units <= 0) return 'Indica las unidades'
  return `Agregar ${formatUnits(units)} ${units === 1 ? 'unidad' : 'unidades'}`
}

/**
 * Entrada de inventario: el usuario escribe cuántas unidades ingresan y ve el
 * stock resultante antes de confirmar. No decide reglas de inventario: solo
 * entrega la cantidad a `onConfirm`.
 */
export const StockEntryPanel: React.FC<StockEntryPanelProps> = ({
  currentStock,
  onConfirm,
  loading = false,
  disabled = false,
  maxStock = STOCK_ENTRY_MAX,
  note = 'Solo registra entradas. Para bajar el stock usa una venta o un ajuste de inventario.'
}) => {
  const current = Number.isFinite(currentStock) ? Math.max(0, Math.trunc(currentStock)) : 0
  const limit = maxEntryUnits(current, maxStock)
  const [units, setUnits] = useState(0)
  /** Candado síncrono: dos clics en el mismo tick no registran dos movimientos. */
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)
  const titleId = useId()

  // Si el stock cambia (entrada aplicada o actualización en tiempo real), la cantidad se revalida.
  useEffect(() => { setUnits(previous => clampEntryUnits(previous, current, maxStock)) }, [current, maxStock])

  const working = loading || busy
  const locked = disabled || working
  const canConfirm = !locked && units > 0

  const confirm = async (): Promise<void> => {
    if (submitting.current || !canConfirm) return
    submitting.current = true
    setBusy(true)
    try {
      const applied = await onConfirm(units)
      if (applied !== false) setUnits(0)
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <section className={styles.root} aria-labelledby={titleId} aria-busy={working}>
      <header className={styles.head}>
        <div className={styles.stock}>
          <span className={styles.label} id={titleId}>Stock actual</span>
          <span className={styles.value}>
            {formatUnits(current)}
            <small className={styles.unit}>{current === 1 ? 'unidad' : 'unidades'}</small>
          </span>
        </div>
        {current <= 0 && <span className={styles.badge}>Agotado</span>}
      </header>

      <p className={styles.note} role='note'>
        <Icon icon='IconInfo' size={14} color='currentColor' style={{ cursor: 'inherit', flex: 'none' }} />
        <span>{note}</span>
      </p>

      <div className={styles.entry}>
        <span className={styles.label}>Unidades a agregar</span>
        <QuantityButton
          editable
          commitOnChange
          disabled={locked}
          handleDecrement={() => { setUnits(previous => clampEntryUnits(previous - 1, current, maxStock)) }}
          handleIncrement={() => { setUnits(previous => clampEntryUnits(previous + 1, current, maxStock)) }}
          inputAriaLabel='Unidades a agregar'
          margin='0'
          max={limit}
          min={0}
          onChangeQuantity={(next) => { setUnits(clampEntryUnits(next, current, maxStock)) }}
          padding='4px 8px'
          quantity={units}
          width='100%'
        />
        {limit === 0 && <span className={styles.hint}>El stock ya está en el máximo permitido.</span>}
      </div>

      <dl className={styles.summary} aria-live='polite'>
        <div className={styles.summaryItem}>
          <dt>Actual</dt>
          <dd>{formatUnits(current)}</dd>
        </div>
        <div className={styles.summaryItem} data-tone={units > 0 ? 'in' : undefined}>
          <dt>Ingresan</dt>
          <dd>{units > 0 ? `+${formatUnits(units)}` : '0'}</dd>
        </div>
        <div className={styles.summaryItem} data-tone='result'>
          <dt>Resultante</dt>
          <dd>{formatUnits(current + units)}</dd>
        </div>
      </dl>

      <div className={styles.actions}>
        <button
          type='button'
          className={styles.confirm}
          disabled={!canConfirm}
          data-busy={working || undefined}
          onClick={() => { void confirm() }}
        >
          {working && <span className={styles.spinner} aria-hidden='true' />}
          <span aria-live='polite'>{entryActionLabel(units, working)}</span>
        </button>
      </div>
    </section>
  )
}
