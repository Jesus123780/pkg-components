import PropTypes from 'prop-types'
import React from 'react'
import clsx from 'clsx'
import { type QuantityButtonProps } from './types'
import { Icon } from '../../atoms'
import { getGlobalStyle } from '../../../helpers'
import type { CSSVariables } from '../../../types/cssVariables'
import { handleAnimationQuantity } from './helpers/index'
import styles from './styles.module.css'

export const QuantityButton: React.FC<QuantityButtonProps> = ({
  border,
  margin,
  padding,
  label = '',
  quantity = 0,
  disabled = false,
  showNegativeButton = false,
  showPositiveButton = false,
  validationOne = false,
  classNameQuantity = '',
  validationZero = false,
  width,
  handleDecrement = () => {

  },
  handleIncrement = () => {

  },
  editable = false,
  min = 0,
  max,
  onChangeQuantity,
  commitOnChange = false,
  inputAriaLabel = 'Cantidad',
  ...props
}) => {
  const validateZero = validationZero && quantity >= 0
  const [animation, setAnimation] = React.useState('')
  const [draft, setDraft] = React.useState(String(quantity))

  React.useEffect(() => { setDraft(String(quantity)) }, [quantity])

  /** Normaliza lo escrito: solo enteros dentro de [min, max]; vacío o inválido vuelve al valor actual. */
  const commitDraft = (step = 0): void => {
    if (step === 0 && draft === String(quantity)) return
    const parsed = /^-?\d+$/.test(draft) ? Number(draft) : quantity
    const next = Math.max(min, Math.min(max ?? Number.MAX_SAFE_INTEGER, parsed))
    const bounded = Math.max(min, Math.min(max ?? Number.MAX_SAFE_INTEGER, next + step))
    setDraft(String(quantity))
    if (bounded !== quantity) { onChangeQuantity?.(bounded) }
  }
  const variables: CSSVariables = {
    '--quantity-border': border ?? '1px solid #dcdcdc',
    '--quantity-margin': margin ?? 'auto',
    '--quantity-padding': padding ?? '10px',
    '--quantity-width': width ?? '100%'
  }
  const showValue = editable || Number(quantity) !== 0
  return (
    <div {...props}>
      <div
        className={clsx(styles.container, editable && styles.editableCounter)}
        style={variables}
      >
        <div className={styles.controls} data-test-id='marmita-counter'>
          {showValue && (
            <button
              aria-label={editable ? `Disminuir ${inputAriaLabel}` : undefined}
              className={styles.button}
              disabled={showNegativeButton || validateZero || disabled || (editable && quantity <= min)}
              onClick={() => {
                if (!validationOne) {
                  handleDecrement()
                  handleAnimationQuantity('down', setAnimation)
                }
              }}
              type='button'
            >
              <span className={styles['icon-marmita icon-marmita--minus-sign']}>
                <Icon
                  size={24}
                  icon='IconMinus'
                  color={validateZero ? 'transparent' : getGlobalStyle('--color-primary-red')}
                />
              </span>
            </button>
          )}
          <span className={styles['marmita-counter__value_label']}>
            {label}
          </span>
          {editable
            ? (
              <input
                aria-label={inputAriaLabel}
                className={`${styles['marmita-counter__input']} ${classNameQuantity}`}
                disabled={disabled}
                inputMode='numeric'
                onBlur={() => { commitDraft() }}
                onChange={(event) => {
                  const { value } = event.target
                  if (!/^-?\d*$/.test(value)) return
                  // Escritura en vivo: cada entero válido se aplica ya acotado al rango, así el
                  // total y los límites se ven al instante. Vacío o '-' esperan a Enter/blur.
                  if (commitOnChange && /^\d+$/.test(value)) {
                    const bounded = Math.max(min, Math.min(max ?? Number.MAX_SAFE_INTEGER, Number(value)))
                    setDraft(String(bounded))
                    if (bounded !== quantity) { onChangeQuantity?.(bounded) }
                    return
                  }
                  setDraft(value)
                }}
                onFocus={(event) => { event.target.select() }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    commitDraft()
                  }
                  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                    event.preventDefault()
                    event.stopPropagation()
                    const increasing = event.key === 'ArrowUp'
                    if (increasing ? showPositiveButton : showNegativeButton || validateZero || validationOne) return
                    commitDraft(increasing ? 1 : -1)
                  }
                }}
                pattern='[0-9]*'
                type='text'
                value={draft}
              />
              )
            : Number(quantity) !== 0 && <div className={`${styles['marmita-counter__value']} ${classNameQuantity} ${styles[animation]}`}>
              {validateZero ? null : quantity}
            </div>
          }
          {
            <button
              aria-label={editable ? `Aumentar ${inputAriaLabel}` : undefined}
              className={styles.button}
              disabled={showPositiveButton || disabled || (editable && max !== undefined && quantity >= max)}
              onClick={() => {
                handleAnimationQuantity('up', setAnimation)
                return handleIncrement()
              }}
              type='button'
            >
              <span className={styles['icon-marmita icon-marmita--plus-sign']}>
                <Icon icon='IconPlus' />
              </span>
            </button>
          }
        </div>
      </div>
    </div>
  )
}

QuantityButton.propTypes = {
  border: PropTypes.any,
  classNameQuantity: PropTypes.string,
  disabled: PropTypes.bool,
  handleDecrement: PropTypes.func,
  handleIncrement: PropTypes.func,
  label: PropTypes.string,
  margin: PropTypes.any,
  padding: PropTypes.any,
  quantity: PropTypes.number.isRequired,
  showNegativeButton: PropTypes.bool,
  showPositiveButton: PropTypes.bool,
  validationOne: PropTypes.any,
  validationZero: PropTypes.bool,
  width: PropTypes.string,
  editable: PropTypes.bool,
  min: PropTypes.number,
  max: PropTypes.number,
  onChangeQuantity: PropTypes.func,
  commitOnChange: PropTypes.bool,
  inputAriaLabel: PropTypes.string
}
