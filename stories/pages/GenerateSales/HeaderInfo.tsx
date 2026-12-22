import React from 'react'
import {
  Column,
  Row,
  Icon,
  Text
} from '../../atoms'
import { PercentBadge } from '../../molecules'
import { getGlobalStyle, numberFormat } from '../../../utils'
import { InlineValueSkeleton } from './components/skeletons'
import styles from './styles.module.css'

interface HeaderInfoProps {
  client: {
    clientName: string
    ccClient: string
    ClientAddress: string
    clientNumber: string
  }
  totalProductPrice: string | number
  /** Rótulo del importe ("Total" por defecto; "A cobrar" cuando ya incluye domicilio, propina y redondeo). */
  totalLabel?: string
  /** Desglose en texto para la ayuda y el lector de pantalla. */
  totalDetail?: string
  payId: string
  discountPercent?: number
  discountAmount?: number
  /** Total number of line items currently in the cart. */
  productCount?: number
  handleOpenAside: () => void
  /** El cliente elegido aún no llega: marcador en lugar de "Sin cliente". */
  clientLoading?: boolean
  /** El medio de pago elegido aún no se resuelve: marcador en lugar de "Sin seleccionar". */
  paymentLoading?: boolean
}

export const HeaderInfo: React.FC<HeaderInfoProps> = ({
  client = {
    clientName: '',
    ccClient: '',
    ClientAddress: '',
    clientNumber: ''
  },
  totalProductPrice = 0,
  totalLabel = 'Total',
  totalDetail = '',
  payId = '',
  discountPercent = 0,
  discountAmount = 0,
  productCount = 0,
  handleOpenAside = () => { },
  clientLoading = false,
  paymentLoading = false
}) => {
  const hasDiscount = discountPercent > 0 || discountAmount > 0
  const missingPayment = !paymentLoading && (payId.trim() === '' || payId === 'Sin seleccionar')
  const resolvedClientName = (client?.clientName ?? '').trim()
  const resolvedPhone = (client?.clientNumber ?? '').trim()

  return (
    <Column className={styles['header-info']}>
      <Row>
        <Column alignItems='flex-start' justifyContent='center'>
          <Row
            alignItems='center'
            className={styles['header-info_content']}
            onClick={handleOpenAside}
          >
            <span className={styles['header-info__avatar']} aria-hidden='true'>
              <Icon
                icon='IconUser'
                size={20}
                color={getGlobalStyle('--color-icons-primary')}
                style={{ cursor: 'inherit' }}
              />
            </span>
            <Column alignItems='flex-start' justifyContent='center'>
              {/* Client name */}
              <Text className={styles['header-info__client-name']} title={client?.clientName}>
                {resolvedClientName !== ''
                  ? resolvedClientName
                  : clientLoading
                    ? <InlineValueSkeleton width={120} height={14} label='Cargando cliente…' />
                    : 'Sin cliente'
                }
              </Text>

              {/* Phone + item count row */}
              <div className={styles['header-info__meta']}>
                {resolvedPhone !== '' && (
                  <span className={styles['header-info__meta-item']}>
                    <Icon
                      icon='IconPhone'
                      size={10}
                      color={getGlobalStyle('--color-neutral-gray-dark')}
                    />
                    {resolvedPhone}
                  </span>
                )}
                {productCount > 0 && (
                  <span className={styles['header-info__meta-item']}>
                    <Icon
                      icon='IconShopping'
                      size={10}
                      color={getGlobalStyle('--color-neutral-gray-dark')}
                    />
                    <span className={styles['header-info__meta-item--highlight']}>
                      {productCount}
                    </span>
                    {productCount === 1 ? ' producto' : ' productos'}
                  </span>
                )}
              </div>

              {/* Discount row */}
              {hasDiscount && (
                <div className={styles['header-info__discount']}>
                  {discountPercent > 0 && (
                    <PercentBadge percentOverride={-discountPercent} precision={0} size='small' showSign={false} />
                  )}
                  {discountAmount > 0 && (
                    <span className={styles['header-info__discount-amount']}>
                      -{String(numberFormat(Number(discountAmount), { style: 'currency', minimumFractionDigits: 0, maximumFractionDigits: 2 }))}
                    </span>
                  )}
                </div>
              )}
            </Column>
          </Row>
        </Column>
        <button
          type='button'
          className={styles['header-info__client-info_payment']}
          onClick={handleOpenAside}
          title={totalDetail !== '' ? totalDetail : undefined}
          aria-label={`${totalLabel} ${String(totalProductPrice)}${totalDetail !== '' ? ` (${totalDetail})` : ''}. Método de pago: ${paymentLoading ? 'cargando' : missingPayment ? 'sin seleccionar' : payId}`}
        >
          <span className={styles['header-info__total-label']}>{totalLabel}</span>
          <span className={styles['header-info__total']}>{totalProductPrice}</span>
          <span
            className={`${styles['header-info__pay-chip']} ${missingPayment ? styles['header-info__pay-chip--missing'] : ''}`}
          >
            {paymentLoading
              ? <InlineValueSkeleton width={72} height={10} label='Cargando medio de pago…' />
              : missingPayment ? 'Elegir método de pago' : payId}
          </span>
        </button>
      </Row>
    </Column>
  )
}
