'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { formatNumber, getCurrencySymbol } from '../../../utils/numberLocale'
import { Icon } from '../../atoms/Icon'
import { AmountInput } from '../../molecules/Inputs/AmountInput'
import { InputHooks } from '../../molecules/Inputs/InputHooks/InputHooks'
import { type OptionCard, OptionCards } from '../../molecules/OptionCards'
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

/** De dónde salen las unidades. Las reglas (costo, asiento, permisos) las decide quien usa el panel. */
export interface StockEntryOrigin extends Omit<OptionCard, 'value'> {
  id: string
  /** `link`: el origen se registra en otra pantalla; el panel muestra su botón en lugar de la cantidad. */
  kind?: 'entry' | 'link'
  /** Texto del botón de un origen `link`. */
  actionLabel?: string
  /** Qué pasa con el inventario y el costo al registrar. */
  effect?: string
  /** Costo por unidad: obligatorio, opcional o no se pide (por defecto). */
  cost?: 'required' | 'optional'
  costHint?: string
  /** Motivo: obligatorio, opcional o no se pide (por defecto). */
  note?: 'required' | 'optional'
  notePlaceholder?: string
  /** Otros orígenes que podrían ser el correcto: un botón por cada uno, que lo elige. */
  alternatives?: ReadonlyArray<{ id: string, label: string }>
  alternativesLabel?: string
}

export interface StockEntryDetails {
  origin: string
  /** Decimal con punto («2500.5»); null si se dejó vacío o no se pide. */
  unitCost: string | null
  note: string | null
}

const NOTE_MAX = 300

/** Costo escrito → decimal positivo; null si está vacío, es cero o no es un número. */
export const parseEntryCost = (value: string): string | null => {
  const text = value.trim()
  return text !== '' && Number.isFinite(Number(text)) && Number(text) > 0 ? text : null
}

export interface StockEntryPanelProps {
  /** Existencias confirmadas por el backend. */
  currentStock: number
  /**
   * Registra la entrada de `units` unidades. Resolver `false` indica que no se
   * aplicó (el panel conserva la cantidad para reintentar).
   */
  onConfirm: (units: number, details?: StockEntryDetails) => Promise<boolean | void> | boolean | void
  /** Hay una entrada en curso (deshabilita todo y muestra progreso). */
  loading?: boolean
  disabled?: boolean
  /** Stock máximo admitido tras la entrada. */
  maxStock?: number
  /** Nota bajo el stock actual. */
  note?: string
  /** Orígenes que se ofrecen, en orden. Sin orígenes el panel solo pide la cantidad. */
  origins?: readonly StockEntryOrigin[]
  /** Origen marcado al abrir; si cambia, se aplica mientras el usuario no haya elegido otro. */
  defaultOrigin?: string | null
  /** Pulsaron el botón de un origen `link`. */
  onOriginAction?: (origin: string) => void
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
  note = 'Solo registra entradas. Para bajar el stock usa una venta o un ajuste de inventario.',
  origins,
  defaultOrigin = null,
  onOriginAction
}) => {
  const current = Number.isFinite(currentStock) ? Math.max(0, Math.trunc(currentStock)) : 0
  const limit = maxEntryUnits(current, maxStock)
  const [units, setUnits] = useState(0)
  /** Candado síncrono: dos clics en el mismo tick no registran dos movimientos. */
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)
  const titleId = useId()
  const root = useRef<HTMLElement>(null)
  /** El botón de una alternativa se desmonta al elegirla: el foco pasa a la tarjeta de su origen. */
  const focusOrigin = useRef(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [cost, setCost] = useState('')
  const [reason, setReason] = useState('')
  /** AmountInput conserva su propio texto: se monta de nuevo para vaciarlo. */
  const [resetCount, setResetCount] = useState(0)
  const asksOrigin = origins != null
  const origin = origins?.find(item => item.id === picked) ?? origins?.find(item => item.id === defaultOrigin) ?? null
  const originId = origin?.id
  useEffect(() => {
    if (!focusOrigin.current) return
    focusOrigin.current = false
    root.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus()
  }, [originId])
  const isLink = origin?.kind === 'link'
  const unitCost = origin?.cost != null ? parseEntryCost(cost) : null
  const entryNote = origin?.note != null ? reason.trim() : ''
  const missing = !asksOrigin
    ? null
    : origin == null
      ? 'Elige de dónde salen'
      : origin.cost === 'required' && unitCost == null
        ? 'Indica el costo por unidad'
        : origin.note === 'required' && entryNote === '' ? 'Escribe el motivo' : null

  // Si el stock cambia (entrada aplicada o actualización en tiempo real), la cantidad se revalida.
  useEffect(() => { setUnits(previous => clampEntryUnits(previous, current, maxStock)) }, [current, maxStock])

  const working = loading || busy
  const locked = disabled || working
  const canConfirm = !locked && units > 0 && missing == null && !isLink

  const confirm = async (): Promise<void> => {
    if (submitting.current || !canConfirm) return
    submitting.current = true
    setBusy(true)
    try {
      const applied = await (origin == null ? onConfirm(units) : onConfirm(units, { origin: origin.id, unitCost, note: entryNote === '' ? null : entryNote }))
      if (applied !== false) {
        setUnits(0)
        setCost('')
        setReason('')
        setResetCount(count => count + 1)
      }
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <section ref={root} className={styles.root} aria-labelledby={titleId} aria-busy={working}>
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

      {asksOrigin && (
        <OptionCards
          disabled={locked}
          label='¿De dónde salen estas unidades?'
          name={`${titleId}-origin`}
          onChange={setPicked}
          options={origins.map(({ id, title, description, icon, badge, disabled: off }) => ({ value: id, title, description, icon, badge, disabled: off }))}
          value={origin?.id ?? null}
        />
      )}
      {origin?.effect != null && <p className={styles.effect} aria-live='polite'>{origin.effect}</p>}

      {origin?.alternatives != null && origin.alternatives.length > 0 && (
        <div
          aria-label={origin.alternativesLabel == null ? 'Otras opciones' : undefined}
          aria-labelledby={origin.alternativesLabel == null ? undefined : `${titleId}-alternatives`}
          className={styles.alternatives}
          role='group'
        >
          {origin.alternativesLabel != null && <span className={styles.hint} id={`${titleId}-alternatives`}>{origin.alternativesLabel}</span>}
          {origin.alternatives.map(({ id, label }) => (
            <button key={id} type='button' className={styles.alternative} disabled={locked} onClick={() => { focusOrigin.current = true; setPicked(id) }}>{label}</button>
          ))}
        </div>
      )}

      {isLink && origin != null && (
        <div className={styles.actions}>
          <button type='button' className={styles.confirm} disabled={locked} onClick={() => { onOriginAction?.(origin.id) }}>
            {origin.actionLabel ?? 'Continuar'}
          </button>
        </div>
      )}

      {/* Sin origen elegido no se pide la cantidad: su significado depende de la respuesta. */}
      {(!asksOrigin || (origin != null && !isLink)) && (
        <>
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

          {origin != null && (origin.cost != null || origin.note != null) && (
            // Enter en estos campos no debe enviar el formulario que contenga el panel.
            <div className={styles.fields} onKeyDown={event => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault() }}>
              {origin.cost != null && (
                <div>
                  <AmountInput
                    allowNegativeValue={false}
                    decimalsLimit={2}
                    density='compact'
                    disabled={locked}
                    key={resetCount}
                    label={origin.cost === 'required' ? 'Costo por unidad*' : 'Costo por unidad (opcional)'}
                    name={`${titleId}-cost`}
                    onValueChange={value => { setCost(value == null ? '' : String(value)) }}
                    placeholder='0'
                    prefix={getCurrencySymbol()}
                  />
                  {origin.costHint != null && <span className={styles.hint}>{origin.costHint}</span>}
                </div>
              )}
              {origin.note != null && (
                <InputHooks
                  autoComplete='off'
                  density='compact'
                  disabled={locked}
                  maxLength={NOTE_MAX}
                  name={`${titleId}-note`}
                  onChange={event => { setReason(event.target.value) }}
                  placeholder={origin.notePlaceholder}
                  title={origin.note === 'required' ? 'Motivo*' : 'Motivo (opcional)'}
                  value={reason}
                />
              )}
            </div>
          )}

          <div className={styles.actions}>
            <button
              type='button'
              className={styles.confirm}
              disabled={!canConfirm}
              data-busy={working || undefined}
              onClick={() => { void confirm() }}
            >
              {working && <span className={styles.spinner} aria-hidden='true' />}
              <span aria-live='polite'>{units > 0 && missing != null && !working ? missing : entryActionLabel(units, working)}</span>
            </button>
          </div>
        </>
      )}
    </section>
  )
}
