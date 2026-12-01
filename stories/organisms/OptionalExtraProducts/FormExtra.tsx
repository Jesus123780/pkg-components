import React from 'react'

import { Button, CheckboxCube } from '../../atoms'
import { InputHooks } from '../../molecules'
import styles from './FormExtra.module.css'
import type { ListRule } from './selectionRule'
import { describeListRule, MAX_SELECTION_LIMIT, toListRule } from './selectionRule'

export interface SelectedExtra {
  title: string
  numberLimit: number
  minLimit?: number
  required: number
}

interface Props {
  isEdit?: boolean
  showInformation?: boolean
  /** Crear: nombre de la nueva lista. */
  title?: string
  setTitle?: (text: string) => void
  /** Crear: máximo de opciones a elegir. */
  numberLimit?: number | string
  setNumberLimit?: (value: number) => void
  /** Crear: mínimo de opciones a elegir (0 = opcional). */
  minLimit?: number
  setMinLimit?: (value: number) => void
  /** Editar: lista seleccionada. */
  selectedExtra?: SelectedExtra
  setSelectedExtra?: (args: SelectedExtra | ((prev: SelectedExtra) => SelectedExtra)) => void
  handleAddList?: (args: { title: string, numberLimit: number, minLimit: number }) => void
  sendNotification?: (args: { description: string, title: string, backgroundColor: string }) => void
}

interface StepperProps {
  label: string
  value: number
  min: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
}

const Stepper = ({ label, value, min, max, disabled = false, onChange }: StepperProps): React.JSX.Element => (
  <div className={styles.stepper_field}>
    <span className={styles.stepper_label}>{label}</span>
    <div className={styles.stepper} aria-disabled={disabled}>
      <button
        type='button'
        aria-label={`Disminuir ${label.toLowerCase()}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-live='polite'>{value}</output>
      <button
        type='button'
        aria-label={`Aumentar ${label.toLowerCase()}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  </div>
)

const MODES = [
  {
    value: 'optional',
    label: 'Opcional',
    description: 'Puede elegir o no.'
  },
  {
    value: 'required',
    label: 'Obligatorio',
    description: 'Se pide elegir el mínimo.'
  }
] as const

/**
 * Formulario para crear o editar una lista de opciones ("Salsas", "Toppings").
 *
 * Regla única: `mínimo <= elegidas <= máximo`.
 * - Opcional → mínimo 0.
 * - Obligatorio → mínimo >= 1.
 * El máximo limita lo que el cliente elige, no cuántas opciones tiene la lista.
 * @param props Propiedades del formulario.
 * @returns Formulario de la lista.
 */
export const FormExtra: React.FC<Props> = ({
  isEdit = false,
  showInformation = true,
  title = '',
  setTitle = () => undefined,
  numberLimit = 1,
  setNumberLimit = () => undefined,
  minLimit = 0,
  setMinLimit = () => undefined,
  selectedExtra = { numberLimit: 1, minLimit: 0, required: 0, title: '' },
  setSelectedExtra = () => undefined,
  handleAddList = () => undefined,
  sendNotification = () => undefined
}) => {
  const currentTitle = isEdit ? selectedExtra.title ?? '' : title
  const rule: ListRule = isEdit
    ? toListRule({ min: selectedExtra.minLimit, max: selectedExtra.numberLimit, required: selectedExtra.required })
    : toListRule({ min: minLimit, max: numberLimit })
  const isRequired = rule.min >= 1
  const emptyTitle = currentTitle.trim() === ''

  const applyRule = (next: ListRule): void => {
    const normalized = toListRule(next)
    if (isEdit) {
      setSelectedExtra(prev => ({
        ...prev,
        numberLimit: normalized.max,
        minLimit: normalized.min,
        required: normalized.min >= 1 ? 1 : 0
      }))
      return
    }
    setNumberLimit(normalized.max)
    setMinLimit(normalized.min)
  }

  const handleTitle = (value: string): void => {
    if (isEdit) {
      setSelectedExtra(prev => ({ ...prev, title: value }))
      return
    }
    setTitle(value)
  }

  const handleMode = (mode: 'optional' | 'required'): void => {
    applyRule({ ...rule, min: mode === 'required' ? Math.max(1, rule.min) : 0 })
  }

  const handleAddExtraList = (): void => {
    if (emptyTitle) {
      sendNotification({
        description: 'Ingresa un nombre para la lista de opciones.',
        title: 'Falta el nombre de la lista',
        backgroundColor: 'error'
      })
      return
    }
    handleAddList({ title: currentTitle.trim(), numberLimit: rule.max, minLimit: rule.min })
    applyRule({ min: 0, max: 1 })
  }

  return (
    <div className={styles.form}>
      <div className={styles.body}>
        <header className={styles.header}>
          <h3 className={styles.heading}>{isEdit ? 'Editar lista' : 'Nueva lista'}</h3>
          {showInformation && (
            <p className={styles.section_hint}>
              Agrupa opciones que el cliente elige, p. ej. “Salsas” o “Acompañamientos”.
            </p>
          )}
        </header>

        <InputHooks
          name='title'
          title='Nombre de la lista'
          type='text'
          value={currentTitle}
          onChange={(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { handleTitle(event.target.value) }}
          onKeyDown={(event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            if (!isEdit && event.key === 'Enter') {
              event.preventDefault()
              handleAddExtraList()
            }
          }}
        />

        <fieldset className={styles.section}>
          <legend className={styles.section_title}>Obligatoriedad</legend>
          <div className={styles.modes}>
            {MODES.map(mode => {
              const checked = (mode.value === 'required') === isRequired
              return (
                // Toda la tarjeta es clicable; el foco y el teclado (espacio) los maneja el checkbox.
                <div
                  key={mode.value}
                  className={`${styles.mode} ${checked ? styles.mode_checked : ''}`}
                  onClick={() => { handleMode(mode.value) }}
                >
                  <CheckboxCube
                    checked={checked}
                    className={styles.mode_check}
                    id={`${isEdit ? 'extra-mode-edit' : 'extra-mode'}-${mode.value}`}
                    label={(
                      <span className={styles.mode_text}>
                        <strong>{mode.label}</strong>
                        <small>{mode.description}</small>
                      </span>
                    )}
                    name={isEdit ? 'extra-mode-edit' : 'extra-mode'}
                    size='sm'
                    onChange={() => { handleMode(mode.value) }}
                  />
                </div>
              )
            })}
          </div>
        </fieldset>

        <fieldset className={styles.section}>
          <legend className={styles.section_title}>Cantidad que puede elegir</legend>
          <div className={styles.steppers}>
            <Stepper
              label='Mínimo'
              value={rule.min}
              min={isRequired ? 1 : 0}
              max={rule.max}
              disabled={!isRequired}
              onChange={value => { applyRule({ ...rule, min: value }) }}
            />
            <Stepper
              label='Máximo'
              value={rule.max}
              min={Math.max(1, rule.min)}
              max={MAX_SELECTION_LIMIT}
              onChange={value => { applyRule({ ...rule, max: value }) }}
            />
          </div>
        </fieldset>

        <p className={`${styles.summary} ${isRequired ? styles.summary_required : ''}`} aria-live='polite'>
          <strong>{currentTitle !== '' ? currentTitle : 'Tu lista'}:</strong>{' '}
          {describeListRule(rule)}{' '}
          {isRequired ? 'Obligatoria en la tienda online; en caja solo se avisa.' : 'Puede omitirse.'}
        </p>
      </div>

      {!isEdit && (
        <div className={styles.actions}>
          <Button
            disabled={emptyTitle}
            padding='10px'
            primary
            width='100%'
            borderRadius='0.5rem'
            onClick={handleAddExtraList}
          >
            Añadir lista
          </Button>
        </div>
      )}
    </div>
  )
}
