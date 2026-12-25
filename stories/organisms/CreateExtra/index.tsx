import React, { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'

import { AwesomeModal } from '..'
import { MODAL_SIZES } from '../AwesomeModal/constanst'

import { getGlobalStyle } from '../../../utils'

import {
  Button,
  Checkbox,
  Column,
  Icon,
  Row,
  Tag
} from '../../atoms'

import {
  AmountInput,
  InputHooks,
  QuantityButton,
  ToggleSwitch
} from '../../molecules'

import { isExtraSaveConfirmed } from './save'
import styles from './styles.module.css'

export { isExtraSaveConfirmed } from './save'

export interface CreateExtraLine {
  exPid?: string | number | null
  extraName?: string
  extraPrice?: number | string
  forEdit?: boolean
  exState?: boolean
  manageStock?: boolean
  stock?: number
  error?: boolean
  errorName?: boolean
  errorPrice?: boolean
  messageError?: string
  /** Stock already persisted; saved rows cannot go below it (only inventory entries). */
  persistedStock?: number
}

interface ICreateExtra {
  LineItems?: {
    Lines: Array<{
      exPid?: string | number | null
      extraName?: string
      extraPrice?: number | string
      forEdit?: boolean
      exState?: boolean
      manageStock?: boolean
      stock?: number
      persistedStock?: number
      error?: boolean
      errorName?: boolean
      errorPrice?: boolean
      messageError?: string
    }>
  }
  loading?: boolean
  modal?: boolean
  inputRefs?: any
  pId?: any
  selected?: {
    loading: boolean
    exPid: any
  }
  handleCleanLines?: () => void
  handleAdd?: () => void
  handleEdit?: (i: number, item: any) => void
  handleFocusChange?: (i: number) => void
  handleSelect?: (item: any, index: number) => void
  handleLineChange?: (
    i: number,
    field: string,
    value:
    | string
    | number
    | boolean
    | React.ChangeEvent<HTMLInputElement>
  ) => void
  handleRemove?: (i: number, exPid: any) => void
  /**
   * Saves the new rows. The modal closes only when it resolves to a confirmed
   * success (`true`, `{ success: true }` or the `updateMultipleExtProduct`
   * mutation result); validation or backend errors keep it open.
   */
  onSubmitUpdate?: ({ pId }: { pId: any }) => unknown
  setModal?: () => void
  /**
   * Optional image slot rendered at the start of each row (e.g. the
   * complement's image with upload / crop / remove). The app owns the logic.
   */
  renderImage?: (line: CreateExtraLine, index: number) => React.ReactNode
}

/** Teléfono vertical, o tarjetas apiladas (<=1060 px, ver CSS) con poco alto, como en horizontal. */
const COMPACT_QUERY = '(max-width: 768px), (max-width: 1060px) and (max-height: 560px)'

/** En pantallas compactas el modal ocupa toda la pantalla: en 60vh no cabía ni una tarjeta. */
const useIsCompact = (): boolean => {
  const [isCompact, setIsCompact] = useState(false)
  useEffect(() => {
    const media = window.matchMedia?.(COMPACT_QUERY)
    if (media == null) return undefined
    const sync = (): void => setIsCompact(media.matches)
    sync()
    media.addEventListener?.('change', sync)
    return () => media.removeEventListener?.('change', sync)
  }, [])
  return isCompact
}

export const CreateExtra: React.FC<ICreateExtra> = ({
  LineItems = {
    Lines: []
  },
  loading = false,
  modal = false,
  inputRefs,
  pId = null,
  selected = {
    loading: false,
    exPid: null
  },
  handleCleanLines = () => { },
  handleAdd = () => { },
  handleEdit = (i, item) => { return { i, item } },
  handleFocusChange = (i) => { return i },
  handleSelect = (item, index) => { return { item, index } },
  handleLineChange = (i, field, value) => { return { i, field, value } },
  handleRemove = (i, exPid) => { return { i, exPid } },
  onSubmitUpdate = ({ pId }) => { return pId },
  setModal = () => { },
  renderImage
}) => {
  const endOfListRef = useRef<HTMLDivElement | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const isCompact = useIsCompact()

  /** Saves and closes only on a confirmed success; errors keep the modal open. */
  const handleSave = async (): Promise<void> => {
    if (submitting) return
    setSubmitting(true)
    try {
      const result = await onSubmitUpdate({ pId })
      if (isExtraSaveConfirmed(result)) setModal()
    } catch {
      // The save handler already notified the error; keep the rows to fix them.
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * Stock of each saved complement when the modal opened. Editing a saved
   * complement can only RAISE its stock (an inventory entry); lowering it must go
   * through a sale or an inventory adjustment so the kardex and accounting stay
   * consistent. Captured on the first render of each open, reset on close.
   */
  const stockFloorsRef = useRef<Map<string, number>>(new Map())
  useEffect(() => {
    if (!modal) stockFloorsRef.current = new Map()
  }, [modal])

  const lines = LineItems?.Lines ?? []

  const disabled = false

  const disabledButtonSave =
    loading ||
    submitting ||
    lines.length === 0 ||
    !lines.some(
      item =>
        item?.exPid === undefined ||
        item?.exPid === null
    )

  /**
   * Calcula una cantidad válida para el control de stock.
   */
  const getStock = (value?: number) => {
    const stock = Number(value)

    return Number.isFinite(stock) && stock >= 1
      ? stock
      : 1
  }

  /**
   * Controla los cambios de cantidad.
   */
  const handleStockChange = (
    index: number,
    currentStock: number,
    operation: 'increment' | 'decrement',
    floor = 1
  ) => {
    const nextStock = operation === 'increment'
      ? currentStock + 1
      : Math.max(floor, currentStock - 1)

    handleLineChange(index, 'stock', nextStock)
  }

  /**
   * Elimina la última línea que aún no está guardada en base de datos.
   *
   * Un complemento se considera "sin guardar" cuando no tiene `exPid`. Al
   * decrementar el contador del footer solo se retira esa última fila local,
   * nunca una que ya exista en el backend.
   */
  const handleRemoveLastUnsaved = () => {
    for (let index = lines.length - 1; index >= 0; index--) {
      const exPid = lines[index]?.exPid

      if (exPid === undefined || exPid === null || exPid === '') {
        handleRemove(index, exPid ?? null)
        return
      }
    }
  }

  const hasUnsavedLine = lines.some(item => {
    const exPid = item?.exPid
    return exPid === undefined || exPid === null || exPid === ''
  })

  /**
   * Controla la activación del stock.
   */
  const handleStockToggle = (
    index: number,
    extra: (typeof lines)[number]
  ) => {
    const next = !extra.manageStock

    handleLineChange(index, 'manageStock', next)

    if (next) {
      const stock = Number(extra.stock)

      if (!Number.isFinite(stock) || stock < 1) {
        handleLineChange(index, 'stock', 1)
      }
    }
  }

  return (
    <AwesomeModal
      borderRadius={getGlobalStyle('--border-radius-xs')}
      btnCancel={true}
      btnConfirm={false}
      customHeight={isCompact ? '100%' : '60vh'}
      footer={false}
      fullscreen={isCompact}
      header={true}
      height='60vh'
      onHide={setModal}
      padding={0}
      question={false}
      show={modal}
      size={MODAL_SIZES.large}
      title='Añade Complementos'
      zIndex={getGlobalStyle('--z-index-99999')}
    >
      <Column className={styles['create-extra_container']}>

        {/* =====================================================
            CONTENT
        ===================================================== */}

        <div className={styles['content-create-extra']}>

          {lines.map((extra, i) => {
            const exPid = extra?.exPid ?? null
            const price = extra?.extraPrice

            const forEdit = Boolean(extra?.forEdit)
            const manageStock = Boolean(extra?.manageStock)

            const isSelect = selected.exPid === exPid
            const isLoading = selected.loading || loading
            const isDeleting = selected.loading && selected.exPid === exPid

            const errorName = Boolean(extra?.errorName)
            const errorPrice = Boolean(extra?.errorPrice)

            const stock = getStock(extra?.stock)

            // Saved rows: the stock they had when the modal opened is the floor.
            const savedId = exPid === null || exPid === '' ? null : String(exPid)
            if (savedId !== null && !stockFloorsRef.current.has(savedId)) {
              stockFloorsRef.current.set(savedId, getStock(extra?.persistedStock ?? extra?.stock))
            }
            const stockFloor = savedId !== null && manageStock
              ? stockFloorsRef.current.get(savedId) ?? 1
              : 1
            const atFloor = stock <= stockFloor

            return (
              <div
                key={extra?.exPid ?? i}
                className={clsx(
                  styles['contain-item'],
                  isLoading && styles.loading
                )}
              >
                <div className={clsx(styles['contain-item-content'], (errorName || errorPrice) && styles['contain-item-content--error'])}>

                  {/* =====================================================
                      NAME AND PRICE
                  ===================================================== */}

                  <div
                    className={clsx(
                      styles['field-row'],
                      renderImage != null && styles['field-row--image']
                    )}
                  >
                    {renderImage != null && (
                      <div className={styles['field-image']}>
                        {renderImage(extra, i)}
                      </div>
                    )}

                    <div className={styles['field-name']}>
                      <InputHooks
                        name={extra?.extraName}
                        onChange={e => {
                          handleLineChange(
                            i,
                            'extraName',
                            e.target.value
                          )
                        }}
                        required={true}
                        error={errorName}
                        messageError={extra?.messageError}
                        disabled={forEdit && !isSelect}
                        title='Nombre'
                        onFocus={() => {
                          if (isSelect) return null

                          handleFocusChange(i)
                        }}
                        max={180}
                        reference={inputRefs?.current[i]}
                        value={extra?.extraName}
                      />
                    </div>

                    <div
                      className={clsx(
                        styles['field-price'],
                        errorPrice && styles['field-price--error']
                      )}
                    >
                      <AmountInput
                        allowDecimals={true}
                        decimalsLimit={2}
                        label='Precio'
                        disabled={forEdit && !isSelect}
                        name={String(extra?.extraPrice ?? 'extraPrice')}
                        onValueChange={value => {
                          handleLineChange(
                            i,
                            'extraPrice',
                            value ?? ''
                          )
                        }}
                        onFocus={() => {
                          if (isSelect) return null

                          handleFocusChange(i)
                        }}
                        placeholder='Precio'
                        defaultValue={price}
                      />
                      {errorPrice && (
                        <span className={styles['field-price-error']}>
                          Este campo es obligatorio
                        </span>
                      )}
                    </div>

                  </div>

                  {/* =====================================================
                      STOCK CONTROL

                      El selector siempre permanece montado.
                      Solo cambia su visibilidad.
                  ===================================================== */}

                  <div className={styles['stock-control']}>

                    {/* TOGGLE */}

                    <div className={styles['stock-control-toggle']}>
                      <ToggleSwitch
                        checked={manageStock}
                        id={`manageStock-${i}`}
                        name='manageStock'
                        disabled={forEdit && !isSelect}
                        label='Controlar disponibilidad por stock'
                        onChange={() => {
                          handleStockToggle(i, extra)
                        }}
                        successColor='green'
                      />
                    </div>

                    {/* QUANTITY */}

                    <div
                      className={clsx(
                        styles['stock-control-body'],
                        !manageStock &&
                        styles['stock-control-body--hidden']
                      )}
                      title={
                        !manageStock
                          ? undefined
                          : savedId !== null
                            ? `Solo puedes aumentar el stock (entrada de inventario). Para bajarlo de ${stockFloor} usa una venta o un ajuste de inventario.`
                            : 'Define la cantidad disponible del complemento para controlar sus existencias.'
                      }
                      aria-hidden={!manageStock}
                    >
                      <QuantityButton
                        handleDecrement={() => {
                          handleStockChange(i, stock, 'decrement', stockFloor)
                        }}
                        handleIncrement={() => {
                          handleStockChange(i, stock, 'increment', stockFloor)
                        }}
                        // Disables «−» at the floor (no stock decrease from here).
                        showNegativeButton={atFloor}
                        quantity={stock}
                      />
                    </div>

                  </div>

                  {/* =====================================================
                      ACTIONS
                  ===================================================== */}

                  <Row
                    justifyContent='space-between'
                    alignItems='center'
                    as='div'
                    className={styles['contain-item-actions']}
                  >

                    <Column
                      alignItems='center'
                      style={{
                        width: 'min-content'
                      }}
                    >
                      <Checkbox
                        checked={extra?.exState}
                        id={i}
                        label='Obligatorio'
                        name={extra?.exState}
                        onChange={value => {
                          handleLineChange(i, 'exState', value)
                        }}
                      />
                    </Column>

                    {/* DELETE */}

                    <button
                      disabled={disabled || isDeleting}
                      onClick={() => {
                        handleRemove(i, exPid)
                      }}
                      type='button'
                      className={styles['button-action']}
                    >
                      <Icon
                        color={getGlobalStyle('--color-icons-primary')}
                        icon='IconDelete'
                        size={20}
                      />
                    </button>

                    {/* EDIT / SAVE */}

                    {forEdit
                      ? (
                        <>
                          <button
                            disabled={disabled}
                            onClick={() => {
                              if (isSelect) {
                                return handleEdit(i, exPid)
                              }

                              return handleSelect(extra, i)
                            }}
                            type='button'
                            className={styles['button-action']}
                          >
                            <Icon
                              size={20}
                              color={getGlobalStyle(
                                isSelect
                                  ? '--color-icons-primary'
                                  : '--color-icons-primary'
                              )}
                              icon={
                                isSelect
                                  ? 'IconMiniCheck'
                                  : 'IconEdit'
                              }
                            />
                          </button>

                          <span className={styles['saved-tag']}>
                            <Tag
                              label='Guardado'
                              backgroundColor='green'
                            />
                          </span>
                        </>
                        )
                      : (
                        <>
                          <Button
                            disabled={disabled}
                            type='button'
                            className={styles['button-action']}
                            styles={{
                              padding: 0
                            }}
                          >
                            <Icon
                              icon='IconEdit'
                              color={getGlobalStyle('--color-icons-primary')}
                              size={25}
                            />
                          </Button>

                          <Tag label='Sin guardar' />
                        </>
                        )}

                  </Row>

                </div>
              </div>
            )
          })}

          <div ref={endOfListRef} />

        </div>

        {/* =====================================================
            FOOTER ACTIONS
        ===================================================== */}

        <Row
          justifyContent='space-between'
          alignItems='center'
          className={styles['action-buttons']}
        >

          <Button
            onClick={handleCleanLines}
            padding='17px' //
            type='button'
            primary={false}
            styles={{
              borderRadius: getGlobalStyle('--border-radius-none'),
              height: '100%'
            }}
          >
            Limpiar
          </Button>

          <QuantityButton
            handleIncrement={() => {
              endOfListRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'end'
              })

              handleAdd()
            }}
            handleDecrement={handleRemoveLastUnsaved}
            showNegativeButton={!hasUnsavedLine}
            quantity={lines.length}
            disabled={false}
          />

          <Button
            padding={getGlobalStyle('--spacing-xl')}
            styles={{
              borderRadius: getGlobalStyle('--border-radius-none'),
              height: '100%'
            }}
            disabled={disabledButtonSave}
            primary={true}
            loading={loading || submitting}
            onClick={e => {
              e.preventDefault()
              void handleSave()
            }}
          >
            Guardar
          </Button>

        </Row>
      </Column>
    </AwesomeModal>
  )
}
