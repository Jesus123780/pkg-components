'use client'

import clsx from 'clsx'
import type { CSSVariables } from '../../../../types/cssVariables'
import {
  isEmail,
  isPassword,
  onlyLetters,
  rangeLength
} from '../../../../helpers'
import React, { useEffect, useState, type ChangeEvent, type FC } from 'react'
import { Button } from '../../../atoms/Button'
import styles from './styles.module.css'

interface InputProps {
  autoComplete?: string
  border?: string
  checked?: boolean
  disabled?: boolean
  letters?: string
  labelTop?: string
  fontSize?: string
  display?: string
  error?: string
  autoFocus?: boolean
  height?: boolean | string
  email?: boolean
  dataForm?: object | null | any
  labelColor?: string
  margin?: string
  maxWidth?: string
  minWidth?: string
  name?: string
  nit?: boolean
  numeric?: boolean
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void // Ajustado para tipar correctamente el evento
  padding?: string
  paddingInput?: string
  pass?: boolean
  passConfirm?: boolean
  placeholder?: string
  radius?: string
  range?: ValidationRange
  reference?: React.RefObject<HTMLInputElement>
  required?: boolean
  title?: string
  type?: string
  as?: 'textarea' | 'input'
  value?: string | number | readonly string[] // Ajustado para admitir tipos adicionales según el código proporcionado
  width?: string
  labelButton?: string
  onFocus?: () => void
  setDataValue?: () => void
  onBlur?: () => void
}

interface ValidationRange {
  min: number
  max: number
}

export const Input: FC<InputProps> = ({
  autoComplete = 'off',
  border: _border,
  checked = false,
  autoFocus = false,
  dataForm = {},
  disabled = false,
  display: _display,
  email = false,
  error = '',
  labelTop = '35px',
  labelButton = '',
  fontSize = '18px',
  height,
  labelColor: _labelColor,
  letters,
  margin = '0',
  maxWidth = '',
  minWidth = '',
  name = '',
  nit = false,
  numeric = false,
  onChange = (e) => {
    return e
  },
  padding = '',
  paddingInput = '20px 10px',
  pass,
  passConfirm,
  placeholder = '',
  radius = '15px 5px 5px 15px',
  range,
  reference,
  required,
  title = '',
  type = 'text',
  as = 'input',
  value = '',
  width = '100%',
  onFocus = () => {

  },
  setDataValue = () => {

  },
  onBlur = () => {

  },
  ...rest
}) => {
  const isAutoComplete = !autoComplete ? 'off' : autoComplete
  const isEmailValue = email ? 'off' : isAutoComplete
  const [errors, setErrors] = useState<string | boolean>(error)
  const [message, setMessage] = useState('El campo no debe estar vacío')

  const errorFunc = (
    e: ChangeEvent<HTMLInputElement>,
    v: boolean,
    m: string
  ) => {
    setErrors(v)
    v && setMessage(m)
    onChange(e)
  }
  useEffect(() => {
    setErrors(error)
  }, [error])

  const validations = (e: ChangeEvent<HTMLInputElement>) => {
    // Valida que el campo no sea nulo
    if (required) {
      if (e.target.value.length == 0) { return errorFunc(e, true, 'El campo no debe estar vacío') }
      errorFunc(e, false, '')
    }
    // Valida que el campo sea tipo numérico
    if (numeric) {
      if (isNaN(parseFloat(e.target.value))) { return errorFunc(e, true, 'El campo debe ser numérico') }
      errorFunc(e, false, '')
    }
    // Valida que el campo sea solo letras
    if (letters) {
      if (onlyLetters(e.target.value)) { return errorFunc(e, true, 'El campo debe contener solo letras') }
      errorFunc(e, false, '')
    }
    // Valida que el campo esté en el rango correcto
    if (range) {
      if (rangeLength(e.target.value, range.min, range.max)) {
        return errorFunc(
          e,
          true,
          `El rango de caracteres es de ${range.min} a ${range.max}`
        )
      }
      errorFunc(e, false, '')
    }
    // Valida si el campo tiene un formato de email correcto
    if (email) {
      if (isEmail(e.target.value)) { return errorFunc(e, true, 'El formato de email no es válido') }
      errorFunc(e, false, '')
    }
    if (pass) {
      if (isPassword(e.target.value)) {
        return errorFunc(
          e,
          true,
          'La contraseña debe tener al entre 8 y 16 caracteres, al menos un dígito, al menos una minúscula y al menos una mayúscula. Puede tener otros símbolos.'
        )
      }
      errorFunc(e, false, '')
    }
    if (e) {
      return errorFunc(e, false, '')
    }
  }

  const inputVariables: CSSVariables = {
    '--input-font-size': fontSize,
    '--input-margin': margin,
    '--input-padding': paddingInput,
    '--input-radius': radius
  }
  const labelVariables: CSSVariables = { '--input-label-top': labelTop }

  return (
    <div style={{ width, display: 'flex' }}>
      <input
        {...rest}
        autoComplete={type === 'password' ? 'current-password' : isEmailValue}
        autoFocus={autoFocus}
        checked={checked}
        className={clsx(styles.input, Boolean(errors) && styles.inputError)}
        data-required={required}
        disabled={disabled}
        name={name}
        onBlur={onBlur}
        onFocus={onFocus}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          return validations(e)
        }}
        placeholder={placeholder}
        ref={reference}
        style={inputVariables}
        value={value}
      />
      <span
        className={clsx(
          styles.label,
          Boolean(error) && styles.labelError,
          Boolean(value) && styles.labelFilled,
          type === 'date' && styles.labelDate
        )}
        style={labelVariables}
      >
        {title}
      </span>
      <Button
        styles={{ margin: '0 0 0 3px' }}
        primary
        width="207px"
        borderRadius="5px 50px 50px 5px"
        fontSize="22px"
      >
        {labelButton}
      </Button>
    </div>
  )
}
