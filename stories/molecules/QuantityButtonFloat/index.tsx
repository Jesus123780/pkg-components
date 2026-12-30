'use client'

import { type MouseEvent, type FC, useRef } from 'react'
import { Icon, Text } from '../../atoms'
import { EditableInput, type EditableInputProps } from './helpers/EditableInput'
import styles from './styles.module.css'

interface QuantityButtonFloatProps extends EditableInputProps {
  quantity?: number
  editable?: boolean
  editing?: boolean
  open?: boolean
  increment?: boolean
  decrement?: boolean
  /** Accessible name of the quantity (e.g. «Cantidad a devolver de Pizza»); also names the +/- buttons. */
  label?: string
  disabled?: boolean
  disableDecrement?: boolean
  disableIncrement?: boolean
  /**
   * Con `disableIncrement`, el «+» se ve y se anuncia deshabilitado pero sigue recibiendo el clic para explicar el tope.
   * Sin este manejador queda deshabilitado de forma nativa.
   */
  handleIncrementLimit?: () => void
  handleIncrement?: (event?: MouseEvent<HTMLButtonElement>) => void
  handleDecrement?: (event?: MouseEvent<HTMLButtonElement>) => void
  handleToggleEditingStatus?: () => void
}

/**
 * Ancho abierto: `--quantity-float-width` (100px). Ancho de cancelar y confirmar: `--quantity-float-action-width` (30px).
 * El contenedor las redefine cuando necesita botones más anchos, p. ej. al tacto.
 */
export const QuantityButtonFloat: FC<QuantityButtonFloatProps> = ({
  quantity = 0,
  open = false,
  editing = false,
  editable = false,
  decrement = true,
  label,
  disabled = false,
  disableDecrement = false,
  disableIncrement = false,
  increment = true,
  keepWhileEmpty = false,
  handleChangeQuantity = () => null,
  handleIncrementLimit,
  handleIncrement = () => null,
  handleDecrement = () => null,
  handleToggleEditingStatus = () => null,
  handleCancelUpdateQuantity = () => null,
  handleSuccessUpdateQuantity = () => null
} = {}) => {
  /**
   * Al cerrar, la cantidad ya llegó a 0: se conserva el último valor visible
   * para que el número se desvanezca sin mostrar «0» mientras se contrae.
   */
  const lastVisibleQuantity = useRef(quantity)
  if (open && quantity > 0) lastVisibleQuantity.current = quantity
  /** El rebote de cierre solo aplica si estuvo abierto: no se anima al montar el catálogo. */
  const hasOpened = useRef(open)
  if (open) hasOpened.current = true
  const closing = !open && hasOpened.current
  const displayQuantity = open ? quantity : lastVisibleQuantity.current
  const explainsLimit = disableIncrement && !disabled && handleIncrementLimit !== undefined
  const collapsedProps = open ? {} : { tabIndex: -1, 'aria-hidden': true }

  return (
    <div style={{
      position: 'relative',
      width: open ? 'var(--quantity-float-width, 100px)' : '38px'
    }}
    data-open={open}
    className={[styles['quick-add'], !open ? styles['quick-add_initial'] : '', closing ? styles['quick-add_closed'] : '', editing ? styles['quick-add_editing'] : ''].filter(Boolean).join(' ')}
    >
      <>
        {(editable && editing)
          ? (
          <EditableInput
            quantity={quantity}
            label={label}
            keepWhileEmpty={keepWhileEmpty}
            handleChangeQuantity={handleChangeQuantity}
            handleSuccessUpdateQuantity={() => {
              return handleSuccessUpdateQuantity()
            }}
            handleCancelUpdateQuantity={() => {
              return handleCancelUpdateQuantity()
            }}
          />
            )
          : (
          <>
            {decrement &&
              <button type='button' className={styles.collapsible} {...collapsedProps} aria-label={label !== undefined ? `Disminuir ${label}` : undefined} disabled={disabled || disableDecrement} onClick={(event) => {
                return handleDecrement(event)
              }} style={{
                paddingRight: 0
              }}>
                <Icon
                  size={24}
                  width={24}
                  height={24}
                  icon='IconMinus'
                />
              </button>
            }
            <button type='button' className={styles.collapsible} {...collapsedProps} aria-label={label} disabled={disabled} onClick={() => {
              return handleToggleEditingStatus()
            }} >
              <Text
                align='center'
                className={styles.quantity}
              >
                {displayQuantity}
              </Text>
            </button>
            {increment &&
              <button type='button' className={styles.increment} aria-label={label !== undefined ? `Aumentar ${label}` : undefined} disabled={disabled || (disableIncrement && !explainsLimit)} aria-disabled={explainsLimit || undefined} onClick={(event) => {
                if (explainsLimit) return handleIncrementLimit()
                return handleIncrement(event)
              }}>
                <Icon icon='IconPlus' />
              </button>
            }
          </>
            )}
      </>
    </div>
  )
}
