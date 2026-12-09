'use client'

import { type MouseEvent, type FC } from 'react'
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
  handleIncrement?: (event?: MouseEvent<HTMLButtonElement>) => void
  handleDecrement?: (event?: MouseEvent<HTMLButtonElement>) => void
  handleToggleEditingStatus?: () => void
}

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
  handleIncrement = () => null,
  handleDecrement = () => null,
  handleToggleEditingStatus = () => null,
  handleCancelUpdateQuantity = () => null,
  handleSuccessUpdateQuantity = () => null
} = {}) => {
  return (
    <div style={{
      position: 'relative',
      width: open ? '100px' : '38px'
    }}
    className={`${styles['quick-add']} ${!open && styles['quick-add_initial']} ${editing && styles['quick-add_editing']}`}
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
              <button type='button' aria-label={label !== undefined ? `Disminuir ${label}` : undefined} disabled={disabled || disableDecrement} onClick={(event) => {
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
            <button type='button' aria-label={label} disabled={disabled} onClick={() => {
              return handleToggleEditingStatus()
            }} >
              <Text
                align='center'
                className={styles.quantity}
              >
                {quantity}
              </Text>
            </button>
            {increment &&
              <button type='button' aria-label={label !== undefined ? `Aumentar ${label}` : undefined} disabled={disabled || disableIncrement} onClick={(event) => {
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
