'use client'

import React, { type FormEvent } from 'react'
import { Button, Icon, Text } from '../../atoms'
import { AwesomeModal } from '../AwesomeModal'
import { getGlobalStyle } from '../../../utils'
import { isValidDeliveryTime, TimeInput } from './Input'
import styles from './DeliveryTime.module.css'

interface DeliveryTimeProps {
  isOpen?: boolean
  handleDeliveryTimeChange?: (value: string) => void
  deliveryTime?: string | number | null
  loading?: boolean
  setDeliveryTimeOpen?: () => void
  createDeliveryTime?: (minutes: number) => void
}

export const DeliveryTime: React.FC<DeliveryTimeProps> = ({
  isOpen = false,
  handleDeliveryTimeChange = () => {},
  deliveryTime = '',
  loading = false,
  setDeliveryTimeOpen = () => {},
  createDeliveryTime = () => {}
}) => {
  const canSave = !loading && isValidDeliveryTime(deliveryTime)

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (!canSave) return

    setDeliveryTimeOpen()
    createDeliveryTime(Number(deliveryTime))
  }

  return (
    <AwesomeModal
      borderRadius='16px'
      btnCancel={false}
      btnConfirm={false}
      customHeight='auto'
      footer={false}
      header
      height='auto'
      onCancel={setDeliveryTimeOpen}
      onHide={setDeliveryTimeOpen}
      padding={0}
      show={isOpen}
      size={styles.dialog}
      title='Tiempo de entrega'
      titleIcon={(
        <span className={styles.titleIcon}>
          <Icon color='currentColor' icon='time' size={22} style={{ cursor: 'inherit' }} />
        </span>
      )}
      zIndex={getGlobalStyle('--z-index-99999')}
    >
      <form className={styles.content} onSubmit={handleSubmit}>
        <Text as='p' className={styles.description} size='md'>
          Indica el tiempo estimado que verá el cliente antes de realizar su pedido.
        </Text>
        <TimeInput
          onChange={value => handleDeliveryTimeChange(value === null ? '' : String(value))}
          value={deliveryTime}
        />
        <div className={styles.actions}>
          <Button
            className={styles.cancel}
            onClick={setDeliveryTimeOpen}
            size='medium'
            styles={{ color: undefined, outline: undefined, cursor: undefined }}
            type='button'
          >
            Cancelar
          </Button>
          <Button
            className={`${styles.save} ${loading ? styles.loading : ''}`}
            disabled={!canSave}
            iconSize={18}
            loading={loading}
            primary
            size='medium'
            styles={{ color: undefined, outline: undefined, cursor: undefined }}
            type='submit'
          >
            Guardar
          </Button>
        </div>
      </form>
    </AwesomeModal>
  )
}
