'use client'

import React, { useEffect, useRef } from 'react'
import clsx from 'clsx'
import { getGlobalStyle } from '../../../helpers'
import type { CSSVariables } from '../../../types/cssVariables'
import { Icon } from '../Icon'
import styles from './styles.module.css'

type CheckboxSize = 'sm' | 'md'

/** Icon size (px) per variant; box sizes live in `styles.module.css`. */
const MARK_SIZE: Record<CheckboxSize, number> = { md: 15, sm: 9 }

interface CheckboxProps {
  checked: boolean
  className?: string
  disabled?: boolean
  id?: any
  indeterminate?: boolean
  label?: any
  name?: any
  /** `md` (default) keeps the original look; `sm` is a compact, minimal box. */
  size?: CheckboxSize
  onChange: (event: React.ChangeEvent<HTMLInputElement>, id?: any) => void
}

export const CheckboxCubeToMemo: React.FC<CheckboxProps> = ({
  checked,
  className = '',
  disabled = false,
  id,
  indeterminate = false,
  label,
  name,
  onChange = () => { },
  size = 'md',
  ...restProps
}) => {
  const inputEl = useRef<HTMLInputElement>(null)
  // Estado mixto (p. ej. «seleccionar todos» con una parte marcada): solo existe como propiedad del DOM;
  // así el lector de pantalla anuncia «mixto» y la caja muestra un guion en vez de quedar vacía.
  const mixed = indeterminate && !checked
  useEffect(() => {
    if (inputEl.current !== null) inputEl.current.indeterminate = mixed
  }, [mixed])

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    return onChange(event, id)
  }

  // Sin esto la caja deshabilitada conservaba el color activo y parecía seleccionable.
  const disabledStyles: CSSVariables = {
    color: getGlobalStyle('--color-neutral-gray-silver'),
    cursor: 'not-allowed',
    '--checkbox-color': getGlobalStyle('--color-neutral-gray-silver')
  }
  const small = size === 'sm'
  return (
    <span
      className={clsx(styles.root, className)}
      id={id}
      style={disabled ? disabledStyles : {}}
      {...restProps}
    >
      {mixed && (
        <div className={clsx(styles.mark, small && styles.markSm)} data-indeterminate='true'>
          <span style={{ background: getGlobalStyle('--color-icons-white'), borderRadius: 1, height: 2, width: '50%' }} />
        </div>
      )}
      {checked && (
        <div className={clsx(styles.mark, styles.markAnimated, small && styles.markSm)}>
          <Icon
            color={getGlobalStyle('--color-icons-white')}
            icon='IconMiniCheck'
            size={MARK_SIZE[size]}
          />
        </div>
      )}
      <input
        checked={checked}
        className={clsx(styles.input, small && styles.inputSm)}
        disabled={disabled}
        id={`checkbox-${id}`}
        name={name}
        onChange={handleChange}
        ref={inputEl}
        type="checkbox"
      />
      <label
        className={clsx(
          styles.label,
          small && styles.labelSm,
          label !== undefined && label !== null && label !== '' && styles.withText,
          (checked || mixed) && styles.checked,
          className
        )}
        htmlFor={`checkbox-${id}`}
      >
        {label}
      </label>
    </span>
  )
}

/**
 * Comparing only `checked` kept a stale `onChange`/`label`/`disabled` from the
 * first render (e.g. a handler closing over old form state). Re-render when any
 * prop that affects output or behavior changes.
 */
export const CheckboxCube = React.memo(CheckboxCubeToMemo, (prevProps, nextProps) => {
  return prevProps.checked === nextProps.checked &&
    prevProps.indeterminate === nextProps.indeterminate &&
    prevProps.disabled === nextProps.disabled &&
    prevProps.label === nextProps.label &&
    prevProps.onChange === nextProps.onChange &&
    prevProps.size === nextProps.size &&
    prevProps.className === nextProps.className
})
