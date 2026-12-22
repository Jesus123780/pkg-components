'use client'
import React, { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { isCC, isEmail, isPassword, onlyLetters, valNit, validatePhoneNumber } from '../../../../utils'
import { getGlobalStyle } from '../../../../helpers'
import { Column, Icon, Row, Text } from '../../../atoms'
import styles from './styles.module.css'
/**
 * Minimal debounced callback hook.
 * If delay === 0 returns the original callback (no debounce).
 */
const useDebouncedCallback = <Args extends unknown[]>(cb: (...args: Args) => void, delay = 0) => {
  const timerRef = useRef<number | null>(null)
  const cbRef = useRef(cb)
  cbRef.current = cb
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])
  return useCallback((...args: Args) => {
    if (!delay) {
      cbRef.current(...args)
      return
    }
    if (timerRef.current) { clearTimeout(timerRef.current) }
    timerRef.current = window.setTimeout(() => {
      cbRef.current(...args)
      timerRef.current = null
    }, delay)
  }, [delay])
}
const focusNextByTabIndex = (currentElement: HTMLElement): void => {
  const currentTabIndex = currentElement.tabIndex
  if (currentTabIndex < 0) {
    return
  }
  const focusableElements = Array.from(document.querySelectorAll<HTMLElement>([
    'input:not([disabled])',
    'textarea:not([disabled])',
    'button:not([disabled])',
    'select:not([disabled])',
    'a[href]',
    '[tabindex]:not([tabindex="-1"])',
    '[contenteditable="true"]'
  ].join(','))).filter((element) => {
    if (element === currentElement) {
      return false
    }
    if (element.hidden ||
      element.getAttribute('aria-hidden') === 'true') {
      return false
    }
    if (element.getClientRects()
      .length === 0) {
      return false
    }
    return (element.tabIndex >
      currentTabIndex)
  })
  focusableElements.sort((a, b) => a.tabIndex - b.tabIndex)
  const nextElement = focusableElements[0]
  if (!nextElement) {
    return
  }
  nextElement.focus()
  if (nextElement instanceof
    HTMLInputElement ||
    nextElement instanceof
    HTMLTextAreaElement) {
    try {
      const length = nextElement.value.length
      nextElement.setSelectionRange(length, length)
    } catch {
      // No todos los inputs soportan selection range.
    }
  }
}
/**
 * Validation result
 */
interface ValidationResult {
  valid: boolean
  message: string
}
/**
 * Input props
 */
export interface InputHooksProps {
  autoComplete?: string
  border?: string
  cc?: boolean
  autoFocus?: boolean
  disabled?: boolean
  email?: boolean
  error?: string | boolean
  letters?: boolean
  maxWidth?: string
  marginBottom?: React.CSSProperties['marginBottom']
  name?: string
  nit?: boolean
  numeric?: boolean
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, hasError: boolean) => void
  paddingInput?: string
  pass?: boolean
  passConfirm?: {
    passValue: number | string
    validate: number | string
  }
  placeholder?: string
  range?: {
    max: number | string
    min: number | string
  } | null
  containerRef?: React.RefObject<HTMLDivElement>
  required?: boolean
  title?: string
  messageError?: string
  /**
   * Error controlado por el formulario (p. ej. validación propia o respuesta del servidor). Si se define
   * (incluso vacío) reemplaza al error de la validación interna: texto no vacío = campo inválido con ese mensaje.
   */
  errorMessage?: string
  /** Id del control (etiquetas externas, foco programático); el mensaje usa `${id}-message`. */
  id?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  rows?: number
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'textarea'
  as?: 'input' | 'textarea'
  value?: string
  width?: string
  info?: string
  /** Límite nativo de caracteres (también recorta al pegar). Se reenvía al campo. */
  maxLength?: number
  max?: number
  step?: number
  /**
     * Orden de navegación por teclado.
     *
     * Enter -> siguiente tabIndex
     */
  tabIndex?: number
  onFocus?: (e: React.FocusEvent<HTMLTextAreaElement | HTMLInputElement>) => void
  onBlur?: (e: React.FocusEvent<HTMLTextAreaElement | HTMLInputElement>) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  validateOn?: 'change' | 'blur' | 'paste'
  debounceMs?: number
  /**
     * Muestra el botón para ver/ocultar el valor cuando `type='password'`.
     * Por defecto `true`.
     */
  revealable?: boolean
  /** Nombre accesible del campo cuando no hay `title` visible (se aplica al input/textarea). */
  'aria-label'?: string
  /**
   * Densidad del control. `compact` (44 px de alto, sin márgenes verticales externos) para formularios
   * administrativos con muchos campos; `default` conserva la medida histórica.
   */
  density?: 'default' | 'compact'
  /** Solo lectura: se reenvía al control; la etiqueta flota solo con foco o con valor (igual que editable). */
  readOnly?: boolean
}
/**
 * InputHooks
 *
 * @remarks
 * - `onChange` receives second param `hasError` (true when input is invalid) to preserve existing behaviour.
 * - Component is memoized and supports forwarding refs to the underlying input/textarea.
 */
export const InputHooks = forwardRef<HTMLInputElement | HTMLTextAreaElement, InputHooksProps>((props, forwardedRef) => {
  const { autoComplete = 'off', border = '', autoFocus = false, disabled = false, email = false, error = false, letters = false, maxWidth = '', marginBottom, name = '', nit = false, numeric = false, paddingInput = '', pass = false, passConfirm, placeholder = '', range = null, containerRef, required = false, title = '', cc = false, messageError = 'El campo no debe estar vacío', type = 'text', as = 'input', value = '', width = '100%', info = '', max = Infinity, step = undefined, tabIndex, onChange = () => undefined, onFocus = () => undefined, onBlur = () => undefined, onKeyDown = () => undefined, validateOn = 'change', debounceMs = 0, revealable = true, errorMessage, density = 'default', ...rest } = props
  // Internal refs
  const internalRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  // expose internalRef to parent (keeps parity with previous implementation)
  useImperativeHandle(forwardedRef, () => internalRef.current as any, [internalRef])
  // error state
  const [errors, setErrors] = useState<string | boolean>(error || false)
  const [message, setMessage] = useState<string>(messageError)
  const [focused, setFocused] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const canReveal = revealable && type === 'password' && as !== 'textarea'
  const inputType = canReveal && revealed ? 'text' : type
  // stable validators object (memoized)
  const validationRules = useMemo(() => ({
    required: {
      validate: (v: string) => Boolean(required) && v.length === 0,
      message: 'El campo no debe estar vacío'
    },
    numeric: {
      validate: (v: string) => numeric && isNaN(Number(v)),
      message: 'El campo debe ser numérico'
    },
    range: {
      validate: (v: string) => range !== null &&
        (Number((v ?? '').length) < Number(range?.min) || Number((v ?? '').length) > Number(range?.max)),
      message: `El rango de caracteres es de ${range?.min} a ${range?.max}`
    },
    letters: {
      validate: (v: string) => Boolean(letters) && !onlyLetters(v),
      message: 'El campo debe contener solo letras'
    },
    email: {
      validate: (v: string) => email && isEmail(v),
      message: 'El formato de email no es válido'
    },
    pass: {
      validate: (v: string) => Boolean(pass) && !isPassword(v),
      message: 'La contraseña debe tener entre 8 y 16 caracteres, al menos un dígito, al menos una minúscula y al menos una mayúscula. Puede tener otros símbolos.'
    },
    nit: {
      validate: (v: string) => nit && !valNit(v),
      message: 'El nit no es correcto'
    },
    cc: {
      validate: (v: string) => cc && !isCC(v),
      message: 'El número de documento no es correcto'
    },
    tel: {
      validate: (v: string) => type === 'tel' && !validatePhoneNumber(v),
      message: 'El número de teléfono no es correcto'
    },
    passConfirm: {
      validate: (v: string) => Boolean(passConfirm?.validate) && String(v) !== String(passConfirm?.passValue),
      message: 'Las contraseñas no coinciden.'
    }
  }), [required, numeric, range, letters, email, pass, nit, cc, type, passConfirm])
  /**
     * Validate value against rules and return status + message
     */
  const validateInput = useCallback((v: string): ValidationResult => {
    for (const key of Object.keys(validationRules)) {
      // @ts-expect-error - index by key
      const rule = validationRules[key]
      if (rule?.validate?.(v)) {
        return { valid: false, message: rule.message }
      }
    }
    return { valid: true, message: '' }
  }, [validationRules])
  const controlled = errorMessage !== undefined
  const invalid = controlled ? errorMessage !== '' : errors === true
  const shownMessage = controlled ? errorMessage : message
  const inputId = (rest as { id?: string }).id
  const autoId = useId()
  // El control siempre tiene id: el título es un <label for> semántico y su nombre accesible.
  const fieldId = inputId ?? autoId
  const labelId = title !== '' ? `${fieldId}-label` : undefined
  // Etiqueta flotante: arriba con foco o con cualquier valor (incluido 0). En reposo el placeholder
  // se oculta para no superponerse al título. El autocompletado se cubre en CSS (:autofill).
  const hasValue = value !== undefined && value !== null && String(value) !== ''
  const floating = focused || hasValue
  // El mensaje (error o ayuda) describe al campo para los lectores de pantalla.
  const hasMessage = invalid || info !== ''
  const messageId = hasMessage ? `${fieldId}-message` : undefined
  // Conserva la descripción del consumidor (p. ej. una pista externa) y le suma la del mensaje.
  const describedBy = [(rest as { 'aria-describedby'?: string })['aria-describedby'], messageId].filter(Boolean).join(' ')
  const compact = density === 'compact'
  // Densidad default: el mensaje es absoluto bajo el borde, en el margen inferior. Con mensaje se
  // reserva su alto (una línea + separación) sobre el margen del consumidor o el de la clase
  // (0.625rem, igual que `.wrap_input`) para que no invada el elemento siguiente.
  const reserveMessage = hasMessage && !compact
  // Solo longitudes, calc() o var() entran al calc: 'none', 'auto', 'unset'… lo invalidarían y el
  // navegador volvería al margen de la clase (0.625rem), que es la base efectiva en esos casos.
  const baseMarginBottom = typeof marginBottom === 'number' || (typeof marginBottom === 'string' && /^-?\d*\.?\d+$/.test(marginBottom))
    ? `${marginBottom}px`
    : typeof marginBottom === 'string' && /^(-?\d*\.?\d+(px|rem|em|%|vh|vw)|calc\(.+\)|var\(.+\))$/.test(marginBottom.trim())
      ? marginBottom
      : '0.625rem'
  const containerMarginBottom = reserveMessage ? `calc(${baseMarginBottom} + 1.125rem)` : marginBottom
  // keep external error prop in sync (only when prop changes)
  useEffect(() => {
    setErrors(error || false)
  }, [error])
  // Memoize style object to avoid re-creating on each render
  const containerStyle = useMemo<React.CSSProperties>(() => ({
    boxShadow: invalid
      ? `${getGlobalStyle('--box-shadow-red-rose')}`
      : focused
        ? `${getGlobalStyle('--box-shadow-xs')}`
        : border,
    maxWidth,
    marginBottom: containerMarginBottom,
    padding: paddingInput,
    width,
    border: invalid ? '1px solid transparent' : `1px solid ${getGlobalStyle('--color-neutral-gray-silver')}`,
    maxHeight: 'auto',
    minHeight: 'auto'
  }), [invalid, focused, border, maxWidth, containerMarginBottom, paddingInput, width, as])
  const inputStyle = useMemo<React.CSSProperties>(() => ({
    maxHeight: 'auto',
    minHeight: 'auto',
    ...(canReveal ? { paddingRight: '3rem' } : {})
  }), [as, canReveal])
  /**
     * Build a small synthetic event-compatible object for async callbacks.
     * This avoids using React's pooled synthetic event asynchronously.
     */
  const makeEventLike = useCallback((val: string) => {
    return { target: { value: val, name } } as unknown as React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  }, [name])
  /**
     * Core: validate & emit (sync)
     * Used by immediate flows (blur, paste when not debounced, or when debounceMs === 0)
     */
  const emitValidationResult = useCallback((val: string, originalEvent: React.ChangeEvent<any> | null) => {
    const { valid, message: m } = validateInput(val)
    setErrors(!valid)
    setMessage(m || messageError)
    // prefer to forward the original event when available, otherwise send a small synthetic-like event
    const eToSend = originalEvent ?? makeEventLike(val)
    onChange(eToSend as any, !valid)
  }, [validateInput, onChange, makeEventLike, messageError])
  /**
     * Debounced variant of emitValidationResult (only used when debounceMs > 0)
     * It receives (value) and then calls emitValidationResult with a synthetic event.
     */
  const debouncedEmit = useDebouncedCallback((val: string) => {
    emitValidationResult(val, null)
  }, debounceMs)
  // handlers (memoized)
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value: val } = e.target
    // important: call onChange immediately so parent-controlled value updates without input lag
    // but pass current "errors" (stale) so parent can update its state; real validation will come debounced.
    onChange(e, Boolean(errors))
    if (validateOn === 'change') {
      if (debounceMs > 0) {
        // schedule debounced validation that will call onChange later with the real hasError
        debouncedEmit(val)
      } else {
        // immediate validation
        emitValidationResult(val, e)
      }
    }
  }, [onChange, errors, validateOn, debounceMs, debouncedEmit, emitValidationResult])
  const handleBlur = useCallback((e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (validateOn === 'blur' || validateOn === 'change') {
      // on blur we always validate immediately (do not rely on debounced result)
      const val = (e.target as HTMLInputElement).value
      emitValidationResult(val, e as any)
    }
    setFocused(false)
    onBlur(e)
  }, [onBlur, validateOn, emitValidationResult])
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const navKeys = [
      'Enter',
      'Tab',
      'Escape',
      'ArrowDown',
      'ArrowUp',
      'ArrowLeft',
      'ArrowRight',
      'Backspace',
      'Delete'
    ]
    if (navKeys.includes(e.key) &&
      validateOn === 'change' &&
      debounceMs === 0) {
      const val = (e.target as HTMLInputElement | HTMLTextAreaElement).value
      const { valid, message: m } = validateInput(val)
      setErrors(!valid)
      setMessage(m || messageError)
    }
    /**
         * =====================================================
         * TAB
         * =====================================================
         *
         * Totalmente nativo.
         */
    if (e.key === 'Tab') {
      onKeyDown(e)
      return
    }
    /**
         * =====================================================
         * ENTER
         * =====================================================
         *
         * Solo hacemos navegación especial
         * cuando NO es textarea.
         */
    if (e.key === 'Enter' &&
      as !== 'textarea') {
      e.preventDefault()
      focusNextByTabIndex(e.currentTarget)
      onKeyDown(e)
      return
    }
    onKeyDown(e)
  }, [
    onKeyDown,
    validateInput,
    messageError,
    validateOn,
    debounceMs,
    as
  ])
  const handleFocus = useCallback((e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFocused(true)
    onFocus(e)
  }, [onFocus])
  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData('text')
    if (validateOn === 'paste' || validateOn === 'change') {
      // for paste, prefer immediate validation (keeps UX consistent), but if debounce configured, schedule debounced
      if (debounceMs > 0 && validateOn === 'change') {
        debouncedEmit(pasted)
        // also forward immediate change so parent updates value if it relies on controlled flow
        onChange(e as any, Boolean(errors))
      } else {
        emitValidationResult(pasted, e as any)
      }
    } else {
      onChange(e as any, Boolean(errors))
    }
  }, [validateOn, debounceMs, debouncedEmit, emitValidationResult, onChange, errors])
  // attach internalRef to actual DOM node
  const setRef = useCallback((node: HTMLInputElement | HTMLTextAreaElement | null) => {
    internalRef.current = node
  }, [])
  const Component = as === 'textarea' ? 'textarea' : 'input'
  // Mensaje de error/ayuda. En densidad compacta va en flujo, debajo del campo: sin márgenes
  // externos, el mensaje absoluto se superpone a lo que sigue.
  const messageNode = hasMessage && (<Row className={compact ? styles.message_inline : styles.wrap_tooltip} alignItems='center'>
      <Icon icon='IconInfo' size={10} color={getGlobalStyle(invalid ? '--color-icons-error' : '--color-icons-info')} />
      <span className={styles.tooltip} id={messageId} role={controlled && invalid ? 'alert' : undefined} title={compact ? undefined : String(invalid ? shownMessage : info)} style={{ color: getGlobalStyle(invalid ? '--color-text-error' : '--color-text-black') }}>
        {invalid ? shownMessage : info}
      </span>
    </Row>)
  const box = (<div ref={containerRef} style={containerStyle} className={styles.wrap_input} data-density={density} data-message={reserveMessage} data-floating={floating} data-has-label={title !== ''} data-focused={focused} data-invalid={invalid} data-disabled={Boolean(disabled)}>
    <Component {...(rest as any)} id={fieldId} ref={setRef} autoFocus={autoFocus} tabIndex={tabIndex} data-required={Boolean(required)} disabled={Boolean(disabled)} data-required-step={step} name={name} max={typeof range?.max === 'number' ? range.max : undefined} min={typeof range?.min === 'number' ? range.min : undefined} onFocus={handleFocus} onChange={handleChange} onPaste={handlePaste} onBlur={handleBlur} placeholder={placeholder} autoComplete={autoComplete} value={value} aria-invalid={invalid} aria-describedby={describedBy !== '' ? describedBy : undefined} aria-labelledby={(rest as { 'aria-labelledby'?: string })['aria-labelledby'] ?? (rest['aria-label'] ? undefined : labelId)} onKeyDown={handleKeyDown as any} className={styles.input} type={inputType} style={inputStyle} />
    {canReveal && (<button
      type='button'
      className={styles.reveal}
      aria-label={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      aria-pressed={revealed}
      data-revealed={revealed}
      disabled={Boolean(disabled)}
      onMouseDown={(e) => { e.preventDefault() }}
      onClick={() => { setRevealed(v => !v) }}
    >
      <Icon icon={revealed ? 'IconNoShow' : 'IconShowEye'} size={20} color='currentColor' />
    </button>)}
    {title !== '' && (<label id={labelId} htmlFor={fieldId} className={styles['label-input']}>
      {title?.includes('*')
        ? (<>
          {title.replace('*', '')}
          <span style={{
            fontSize: getGlobalStyle('--font-size-xs'),
            marginLeft: getGlobalStyle('--spacing-xs'),
            color: getGlobalStyle('--color-neutral-gray-silver')
          }}>
            (Obligatorio)
          </span>
          <span style={{ color: getGlobalStyle('--color-feedback-error-dark') }}>
            *
          </span>
        </>)
        : (<>{title}</>)}
    </label>)}


    {typeof range?.max !== 'undefined' && range?.max !== null && typeof value === 'string' && as === 'textarea' && (<Column className={styles.range_counter_container} alignItems='flex-end'>
      <Text className={styles.range_counter_text} color='gray'>
        <span style={{
          marginRight: getGlobalStyle('--spacing-sm'),
          color: (value.length > Number(range.max)) ? getGlobalStyle('--color-text-error') : undefined
        }}>
          {value.length}
        </span>/ {range.max}
      </Text>
    </Column>)}
    {!compact && messageNode}
  </div>)
  if (!compact) return box
  return (<div className={styles.compact_field}>
    {box}
    {messageNode}
  </div>)
})
// memo for preventing unnecessary re-renders when props shallowly equal
export default React.memo(InputHooks)
