import React from 'react'

import {
  Column,
  Icon,
  Text
} from '../../atoms'
import { Carousel } from '../Slider'
import styles from './styles.module.css'

export interface Methods {
  id: string
  name: string
  icon: string
}

interface PaymentMethodsProps {
  methods: Methods[]
  payId?: string
  dispatch: React.Dispatch<any>
  /**
   * carousel (default): icon tiles in a horizontal slider; long names may be cut.
   * grid: single-choice radio group with full names (wrap, never ellipsis), arrow-key
   * navigation and a check mark on the selected method (not color alone).
   */
  layout?: 'carousel' | 'grid'
}

const selectMethod = (dispatch: React.Dispatch<any>, id: string): void => {
  dispatch({ type: 'PAYMENT_METHOD', payload: id })
}

/** Por nombre y no por `icon`: los medios «Nequi» ya creados tienen guardado el icono genérico. */
const isNequi = (name: string): boolean => name.replace(/\s+/g, '').toLowerCase() === 'nequi'

const NEXT_KEYS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * Grid variant: WAI-ARIA radio group with roving tab index. Arrow keys move the focus and
 * select (native radio behavior); Home/End jump to the first/last method.
 */
const PaymentMethodsGrid: React.FC<Required<Pick<PaymentMethodsProps, 'methods' | 'payId' | 'dispatch'>>> = ({ methods, payId, dispatch }) => {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = methods.findIndex(method => method.id === payId)
  const focusIndex = selectedIndex >= 0 ? selectedIndex : 0
  const moveTo = (index: number): void => {
    const next = (index + methods.length) % methods.length
    refs.current[next]?.focus()
    selectMethod(dispatch, methods[next].id)
  }
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (event.key in NEXT_KEYS) { event.preventDefault(); moveTo(index + NEXT_KEYS[event.key]); return }
    if (event.key === 'Home') { event.preventDefault(); moveTo(0); return }
    if (event.key === 'End') { event.preventDefault(); moveTo(methods.length - 1) }
  }
  return (
    <div role='radiogroup' aria-label='Medios de pago' className={styles.grid}>
      {methods.map((method, index) => {
        const checked = method.id === payId
        return (
          <button
            key={method.id}
            ref={element => { refs.current[index] = element }}
            type='button'
            role='radio'
            aria-checked={checked}
            tabIndex={index === focusIndex ? 0 : -1}
            className={`${styles.gridMethod} ${checked ? styles.gridSelected : ''}`}
            onClick={() => { selectMethod(dispatch, method.id) }}
            onKeyDown={event => { handleKeyDown(event, index) }}
          >
            {isNequi(method.name)
              ? (
                <span className={`${styles.brandLogo} ${styles.gridBrand}`}>
                  <Icon icon='IconNequi' size={64} color='currentColor' />
                  <span className={styles.srOnly}>{method.name}</span>
                </span>
                )
              : (
                <>
                  <Icon icon={method.icon} size={28} />
                  <span className={styles.gridLabel}>{method.name}</span>
                </>
                )}
            <span className={styles.gridCheck} aria-hidden='true'>
              {checked && <Icon icon='IconMiniCheck' size={16} color='currentColor' />}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Payment method picker. Methods keep their natural size; when they do not fit
 * the available width they become a horizontal slider instead of overflowing.
 */
export const PaymentMethods: React.FC<PaymentMethodsProps> = ({
  methods,
  payId = '',
  dispatch,
  layout = 'carousel'
}) => {
  if (layout === 'grid') return <PaymentMethodsGrid methods={methods} payId={payId} dispatch={dispatch} />
  return (
    <div className={styles.paymentMethodsContainer}>
      <Carousel
        ariaLabel='Medios de pago'
        className={styles.methods}
        navigation
        pagination={false}
        slidesPerView='auto'
        spaceBetween={12}
      >
        {methods.map((method) => (
          <Column className={styles.slide} key={method.id}>
            <button
              aria-label={`Pagar con ${method.name}`}
              aria-pressed={payId === method.id}
              className={`${styles.method} ${isNequi(method.name) ? styles.brandLogo : ''} ${payId === method.id ? styles.selected : ''}`}
              onClick={() => { selectMethod(dispatch, method.id) }}
              type='button'
            >
              <Icon
                icon={isNequi(method.name) ? 'IconNequi' : method.icon}
                color={isNequi(method.name) ? 'currentColor' : undefined}
                size={50}
              />
            </button>
            <Text align='center' className={styles.label}>
              {method.name}
            </Text>
          </Column>
        ))}
      </Carousel>
    </div>
  )
}
