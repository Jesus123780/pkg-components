'use client'

import { getGlobalStyle } from '../../../helpers'
import clsx from 'clsx'
import { Icon } from '../Icon'
import style from './button.module.css'
import { Column } from '../Column'
import type { ButtonProps } from 'typesdefs'

/** Toggle buttons expose their state to assistive tech (forwarded to <button> with the rest). */
/** `size` y `tabIndex` los usa el componente pero no los declara `ButtonProps` de typesdefs. */
export type ButtonComponentProps = ButtonProps & {
  'aria-pressed'?: boolean
  /** Deshabilitado accesible: se ve deshabilitado pero sigue recibiendo el clic (p. ej. para explicar por qué no avanza). */
  'aria-disabled'?: boolean
  /** Tono de peligro para acciones destructivas. Combínalo con primary al confirmar. */
  destructive?: boolean
  /** Acción secundaria discreta (barras de herramientas): superficie neutra, texto e icono del tema. */
  neutral?: boolean
  size?: 'small' | 'medium' | 'large'
  tabIndex?: number
}

export const Button: React.FC<ButtonComponentProps> = ({
  children,
  borderRadius,
  fontSize,
  width,
  padding,
  disabled,
  border,
  color,
  primary = false,
  destructive = false,
  neutral = false,
  loading = false,
  iconSize,
  size,
  styles = {},
  className = '',
  type = '',
  onClick = () => {},
  iconPosition = 'left',
  iconName,
  title = '',
  tabIndex,
  ...res
}) => {
  const buttonStyle = {
    padding: padding ?? (size !== undefined ? undefined : '10px 20px'),
    borderRadius: borderRadius ?? '',
    cursor: res['aria-disabled'] === true ? 'not-allowed' : 'pointer',
    width,
    fontSize,
    color: destructive || neutral
      ? undefined
      : primary ? 'white' : getGlobalStyle('--color-primary-red'),
    ...styles
  }

  const defaultIconSize = {
    small: 20,
    medium: 30,
    large: 40
  }

  const renderIcon =
    typeof iconName === 'string' &&
    iconName.trim() !== '' &&
    !loading
      ? (
        <Column
          justifyContent='center'
          alignItems='center'
          style={{
            width: 'min-content',
            margin:
              iconPosition === 'left'
                ? '0 8px 0 0'
                : '0 0 0 8px'
          }}
        >
          <Icon
            icon={iconName}
            size={
              iconSize ??
              (size !== undefined
                ? defaultIconSize[size]
                : 18)
            }
            color={
              destructive || neutral
                ? 'currentColor'
                : primary ? '#fff' : getGlobalStyle('--color-primary-red')
            }
          />
        </Column>
        )
      : null

  return (
    <button
      tabIndex={tabIndex}
      title={title ?? 'Button'}
      aria-label={title}
      type={type as 'submit' | 'reset' | 'button'}
      disabled={disabled}
      className={clsx(
        style.button,
        {
          [style[`button--${border}`]]:
            border !== undefined,

          [style[`button--${color}`]]:
            border !== undefined,

          [style['button--primary']]:
            primary,

          [style['button--destructive']]:
            destructive,

          [style[`button--border-${border}`]]:
            border !== undefined,

          [style['button--secondary']]:
            !primary && !neutral,
          [style['button--neutral']]:
            neutral && !primary,

          [style[`button--${size}`]]:
            size !== undefined
        },
        className
      )}
      style={buttonStyle}
      onClick={onClick}
      {...res}
    >
      {loading && (
        <div
          className={style.loadingWrapper}
          id='loading'
        >
          <Icon
            icon='IconLoading'
              size={
              iconSize ??
              (size !== undefined
                ? defaultIconSize[size]
                : 30)
            }
            color={destructive ? 'currentColor' : getGlobalStyle(primary ? '--color-base-white' : '--color-icons-primary')}
          />
        </div>
      )}

      <span
        style={
          loading
            ? { opacity: 0 }
            : {
                width: '100%',
                alignItems: 'center',
                // Con icono, este va junto al texto también en botones a todo el ancho.
                justifyContent: styles.justifyContent ?? (renderIcon !== null ? 'center' : 'space-around'),
                display: 'flex'
              }
        }
      >
        {iconPosition === 'left' && renderIcon}

        {children}

        {iconPosition === 'right' && renderIcon}
      </span>
    </button>
  )
}
