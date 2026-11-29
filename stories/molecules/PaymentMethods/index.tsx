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
}

/**
 * Payment method picker. Methods keep their natural size; when they do not fit
 * the available width they become a horizontal slider instead of overflowing.
 */
export const PaymentMethods: React.FC<PaymentMethodsProps> = ({
  methods,
  payId = '',
  dispatch
}) => {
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
              className={`${styles.method} ${payId === method.id ? styles.selected : ''}`}
              onClick={() => {
                dispatch({
                  type: 'PAYMENT_METHOD',
                  payload: method.id
                })
              }}
              type='button'
            >
              <Icon
                icon={method.icon}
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
