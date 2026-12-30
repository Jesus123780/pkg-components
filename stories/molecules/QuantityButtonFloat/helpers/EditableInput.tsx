import React, { type KeyboardEvent } from 'react'
import { Icon, Row } from '../../../atoms'
import { getGlobalStyle } from '../../../../helpers'
import { markEscapeConsumed } from '../../../../utils/overlayStack'
import styles from './styles.module.css'

export interface EditableInputProps {
  handleCancelUpdateQuantity?: () => void
  handleSuccessUpdateQuantity?: () => void
  handleChangeQuantity?: (event: {
    target: { name: string, value: number }
  }) => void
  quantity?: string | number
  /** Accessible name of the typed quantity. */
  label?: string
  /**
   * Keeps the edit open while the field is empty or 0: nothing is reported
   * until a positive quantity is typed, so the owner never sees a transient 0
   * (which in the cart removes the line). Confirming an empty or 0 value
   * cancels the edit and keeps the previous quantity. Default false.
   */
  keepWhileEmpty?: boolean
}

/**
 * EditableInput component for editing product quantity.
 * - Accepts only positive integers
 * - Limits input to 4 digits
 * - Enter confirms change
 * - Escape cancels change
 *
 * @param {EditableInputProps} props
 * @returns {JSX.Element}
 */
export const EditableInput: React.FC<EditableInputProps> = ({
  handleChangeQuantity,
  handleCancelUpdateQuantity,
  handleSuccessUpdateQuantity,
  quantity = '',
  label,
  keepWhileEmpty = false
}) => {
  // Local text of the field (keepWhileEmpty): the owner only receives positive quantities.
  const [draft, setDraft] = React.useState(quantity.toString())

  // The owner may correct what was typed (e.g. cap it to the stock): show its value.
  React.useEffect(() => { setDraft(quantity.toString()) }, [quantity])

  const draftIsEmpty = draft === '' || Number(draft) === 0

  const confirm = (): void => {
    if (keepWhileEmpty && draftIsEmpty) {
      handleCancelUpdateQuantity?.()
      return
    }
    handleSuccessUpdateQuantity?.()
  }

  /**
   * Handles input value change with validation.
   */
  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const { value } = event.target

    if (!/^\d{0,4}$/.test(value)) return

    if (keepWhileEmpty) {
      setDraft(value)
      if (value === '' || Number(value) === 0) return
    }

    handleChangeQuantity?.({
      target: {
        name: 'quantity',
        value: value === '' ? 0 : Number(value)
      }
    })
  }

  /**
   * Handles keyboard interactions.
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault()
      confirm()
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      // Escape cancels this edit only: containers (AwesomeModal, LateralModal) check
      // wasEscapeConsumed()/defaultPrevented and stay open.
      markEscapeConsumed()
      handleCancelUpdateQuantity?.()
    }
  }

  return (
    <Row alignItems='center' style={{ height: '100%' }}>
      <button
        type='button'
        aria-label={label !== undefined ? `Cancelar cambio de ${label}` : 'Cancelar cambio'}
        onClick={handleCancelUpdateQuantity}
        className={styles.button_actions}
      >
        <Icon
          icon='IconCancel'
          size={20}
          color={getGlobalStyle('--color-icons-primary')}
        />
      </button>

      <input
        className={`${styles.editableInput} ${styles.editableInput_anim}`}
        placeholder='000'
        type='text'
        name='quantity'
        aria-label={label}
        inputMode='numeric'
        autoComplete='off'
        value={keepWhileEmpty ? draft : quantity.toString()}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
      />

      <button
        type='button'
        aria-label={label !== undefined ? `Confirmar ${label}` : 'Confirmar cambio'}
        onClick={confirm}
        className={styles.button_actions}
      >
        <Icon
          icon='IconMiniCheck'
          size={15}
          width={15}
          color={getGlobalStyle('--color-feedback-success-light')}
        />
      </button>
    </Row>
  )
}
