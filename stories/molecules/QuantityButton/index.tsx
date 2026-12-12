import PropTypes from 'prop-types'
import React from 'react'
import {
  ButtonDecrement,
  ButtonIncrement,
  ContainerQuantity,
  MarmitaCounter
} from './styled'
import { type QuantityButtonProps } from './types'
import { Icon } from '../../atoms'
import { getGlobalStyle } from '../../../helpers'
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
  const showValue = editable || Number(quantity) !== 0
  return (
    <div {...props}>
      <ContainerQuantity
        className={editable ? styles.editableCounter : undefined}
        border={border}
        margin={margin}
        width={width}
      >
        <MarmitaCounter data-test-id='marmita-counter' padding={padding}>
          {showValue && (
            <ButtonDecrement
              aria-label={editable ? `Disminuir ${inputAriaLabel}` : undefined}
              className={styles['btn-icon btn-icon--primary btn-icon--size-m btn-icon--transparent marmita-counter__btn-decrement']}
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
            </ButtonDecrement>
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
            <ButtonIncrement
              aria-label={editable ? `Aumentar ${inputAriaLabel}` : undefined}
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
            </ButtonIncrement>
          }
        </MarmitaCounter>
      </ContainerQuantity>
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
