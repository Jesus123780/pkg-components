import PropTypes from 'prop-types'
import React from 'react'
import clsx from 'clsx'
import styles from './InputHookProducts.module.css'

interface InputHookProductsProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  borderRadius?: string
  /** Borde de marca con relleno amplio. */
  card?: boolean
  checkbox?: boolean
  color?: string
  /** Campo integrado en un texto, sin borde visible. */
  inputText?: boolean
  margin?: string
  padding?: string
  value?: string
  onChange?: (value: string) => void
}

export const InputHookProducts: React.FC<InputHookProductsProps> = ({
  placeholder = '',
  borderRadius,
  value,
  onChange,
  inputText = false,
  type = 'text',
  color,
  margin,
  padding,
  card = false,
  checkbox = false,
  className,
  style,
  ...props
}) => {
  return (
    <input
      {...props}
      className={clsx(
        styles.input,
        card && styles.card,
        inputText && styles.text,
        checkbox && styles.checkbox,
        className
      )}
      onChange={onChange !== undefined ? e => { onChange(e.target.value) } : undefined}
      placeholder={placeholder}
      style={{
        borderRadius,
        // Las variantes fijan su propio margen y relleno.
        margin: inputText || checkbox ? undefined : margin,
        padding: card || inputText ? undefined : padding,
        color: inputText ? color : undefined,
        ...style
      }}
      type={type}
      value={value ?? ''}
    />
  )
}

InputHookProducts.propTypes = {
  borderRadius: PropTypes.any,
  color: PropTypes.any,
  inputText: PropTypes.any,
  onChange: PropTypes.func,
  onFocus: PropTypes.any,
  placeholder: PropTypes.string,
  type: PropTypes.string,
  value: PropTypes.string
}
