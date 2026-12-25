'use client'

import React, { type FormEvent, useId } from 'react'
import { Button, Icon, Text } from '../../atoms'
import { AmountInput } from '../../molecules/Inputs/AmountInput'
import { AwesomeModal } from '../AwesomeModal'
import { getGlobalStyle } from '../../../utils'
import { getCurrencySymbol } from '../../../utils/numberLocale'
// Mismo diálogo corto que «Tiempo de entrega»: cabecera, campo y acciones se comparten.
import dialog from '../DeliveryTime/DeliveryTime.module.css'
import field from '../DeliveryTime/styles.module.css'
import styles from './GoalModal.module.css'

interface GoalModalProps {
  isOpen?: boolean
  handleGoalChange?: (value: string) => void
  dailyGoal?: string
  loading?: boolean
  setGoalOpen?: () => void
  upsertGoal?: (dailyGoal: string) => void
}

export const GoalModal: React.FC<GoalModalProps> = ({
  isOpen = false,
  handleGoalChange = () => {},
  dailyGoal = '',
  loading = false,
  setGoalOpen = () => {},
  upsertGoal = () => {}
}) => {
  const id = useId()
  const canSave = !loading && Number(dailyGoal) > 0

  const save = (): void => {
    if (!canSave) return

    setGoalOpen()
    upsertGoal(dailyGoal)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    save()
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
      onCancel={setGoalOpen}
      onHide={setGoalOpen}
      padding={0}
      show={isOpen}
      size={dialog.dialog}
      title='Metas del día'
      titleIcon={(
        <span className={dialog.titleIcon}>
          <Icon color='currentColor' icon='IconGoal' size={22} style={{ cursor: 'inherit' }} />
        </span>
      )}
      zIndex={getGlobalStyle('--z-index-99999')}
    >
      <form className={dialog.content} onSubmit={handleSubmit}>
        <Text as='p' className={dialog.description} size='md'>
          Define cuánto quieres vender hoy y mide el progreso de tus ventas frente a ese objetivo.
        </Text>
        <div className={field.inputContainer}>
          <label className={field.label} htmlFor={id}>Meta de ventas</label>
          <div className={`${field.control} ${styles.control}`}>
            <AmountInput
              allowDecimals
              allowNegativeValue={false}
              aria-describedby={`${id}-help`}
              className={styles.amount}
              decimalsLimit={2}
              id={id}
              name='dailyGoal'
              // AmountInput cancela el envío implícito del formulario con Enter.
              onKeyDown={event => { if (event.key === 'Enter') save() }}
              onValueChange={value => handleGoalChange(value != null ? String(value) : '')}
              prefix={getCurrencySymbol()}
              value={dailyGoal}
            />
            <span aria-hidden='true' className={field.unit}>por día</span>
          </div>
          <p className={field.helper} id={`${id}-help`}>Debe ser mayor que cero.</p>
        </div>
        <div className={dialog.actions}>
          <Button
            className={dialog.cancel}
            onClick={setGoalOpen}
            size='medium'
            styles={{ color: undefined, outline: undefined, cursor: undefined }}
            type='button'
          >
            Cancelar
          </Button>
          <Button
            className={`${dialog.save} ${loading ? dialog.loading : ''}`}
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
