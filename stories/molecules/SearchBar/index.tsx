'use client'

/**
 * SearchBar.tsx
 * Clean, typed SearchBar component using CSS Modules.
 *
 * - Handlers are validated and called safely.
 * - Exposes small, predictable API: handleChange receives (value, event),
 *   handleSubmit receives (value, event).
 *
 * JSDoc is in English.
 */

import React, { useState } from 'react'
import { useSearchActivity } from '../../../hooks/useSearchActivity'
import styles from './styles.module.css'
import { PColor } from '../../../assets/colors'
import { IconSearch } from '../../../assets/icons'
import { Icon } from '../../atoms'
import { getGlobalStyle } from '../../../helpers'

/**
 * Props for SearchBar component
 */
export interface SearchBarProps {
  backgroundColor?: string
  placeholder?: string
  width?: string
  padding?: string
  border?: string
  margin?: string
  /**
   * Called on every input change. Receives (value, event).
   */
  handleChange?: (value: string, event?: React.ChangeEvent<HTMLInputElement>) => void
  /**
   * Called on submit (Enter or form submit). Receives (value, event).
   */
  handleSubmit?: (value: string, event?: React.FormEvent<HTMLFormElement>) => void
  /**
   * Optional maxLength for the input
   */
  maxLength?: number
  /** Controlled value. When omitted, the component keeps its own state. */
  value?: string
  /** id of the input, so an external <label htmlFor> can name it. */
  inputId?: string
  /** id of the form, so a submit button outside it can target it with the `form` attribute. */
  formId?: string
  /**
   * Accessible name when no visible label is linked. Defaults to the placeholder,
   * except when `inputId` is given: then an external <label htmlFor> names the input.
   */
  ariaLabel?: string
  /** Accessible name of the search landmark (the form). */
  formAriaLabel?: string
  /** Atajo de teclado que enfoca el campo (aria-keyshortcuts), p. ej. 'F2'. */
  ariaKeyShortcuts?: string
  /** Tecla de acción del teclado virtual (p. ej. `search`). Sin valor, el navegador decide. */
  enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send'
  /** Teclado virtual sugerido (p. ej. `search`). No cambia el valor ni su validación. */
  inputMode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'
  required?: boolean
  disabled?: boolean
  /**
   * Query pending: keeps the right-end spinner on until it finishes. While typing, the spinner
   * shows on its own (after 150 ms), without this prop. Its slot is always reserved so nothing shifts.
   */
  loading?: boolean
  /** When provided, a clear button appears while the field has text. */
  onClear?: () => void
  /** Accessible name of the clear button. */
  clearLabel?: string
}

/**
 * SearchBar - small, focused search input for forms and toolbars.
 * @param props SearchBarProps
 */
export const SearchBar: React.FC<SearchBarProps> = ({
  backgroundColor = '',
  placeholder = 'Search...',
  width = '100%',
  padding = '0px 30px 0',
  border = '',
  margin = '0',
  handleChange = () => { },
  handleSubmit = () => { },
  maxLength,
  value,
  inputId,
  formId,
  ariaLabel,
  formAriaLabel = 'search form',
  ariaKeyShortcuts,
  required,
  disabled,
  loading,
  onClear,
  clearLabel = 'Limpiar búsqueda',
  enterKeyHint,
  inputMode
}) => {
  const [internalQuery, setInternalQuery] = useState<string>('')
  const isControlled = value !== undefined
  const searchQuery = isControlled ? value : internalQuery
  const showSpinner = useSearchActivity(searchQuery, loading)

  const safeCallChange = (value: string, event?: React.ChangeEvent<HTMLInputElement>) => {
    try {
      // call user provided handler but avoid throwing
      handleChange && handleChange(value, event)
    } catch (err) {
      // swallow errors to avoid crashing the UI; log for devs
      // eslint-disable-next-line no-console
      console.error('SearchBar: handleChange threw an error', err)
    }
  }

  const safeCallSubmit = (value: string, event?: React.FormEvent<HTMLFormElement>) => {
    try {
      handleSubmit && handleSubmit(value, event)
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('SearchBar: handleSubmit threw an error', err)
    }
  }

  const onInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = String(event?.target?.value ?? '')
    if (!isControlled) setInternalQuery(next)
    safeCallChange(next, event)
  }

  const onFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    safeCallSubmit(searchQuery, event)
  }

  // Inline style uses CSS variables so module.css can remain static
  const containerStyle: React.CSSProperties = {
    width,
    margin,
    padding,
    // expose values as CSS variables used by module.css (fallbacks exist)
    // padding duplicated to root to preserve original behavior
    // backgroundColor and border are applied via CSS variables so styles.module.css can use them
    // values are sanitized by casting to string
    // Note: keep inline minimal; visual theming should rely on tokens/variables in the app root.
    ['--sb-bg' as string]: backgroundColor || undefined,
    ['--sb-border' as string]: border || undefined
  }

  return (
    <form
      aria-busy={loading}
      id={formId}
      onSubmit={onFormSubmit}
      className={styles['search-bar__form']}
      role="search"
      style={containerStyle}
      aria-label={formAriaLabel}
    >
      <div
        className={styles['search-bar__container']}
        // keep a small inline style for backwards compatibility (padding passed also as CSS var)
        style={{}}
      >
        <span className={styles['search-icon']} aria-hidden="true">
          <Icon
            icon='IconSearch'
            color={getGlobalStyle('--color-icons-primary')}
            size={20}
          />
        </span>

        <input
          id={inputId}
          className={styles['search-input']}
          onChange={onInputChange}
          placeholder={String(placeholder ?? '')}
          type="text"
          value={searchQuery}
          aria-label={ariaLabel ?? (inputId === undefined ? String(placeholder ?? 'search') : undefined)}
          aria-keyshortcuts={ariaKeyShortcuts}
          enterKeyHint={enterKeyHint}
          inputMode={inputMode}
          maxLength={maxLength}
          autoComplete="off"
          required={required}
          disabled={disabled}
        />
        {onClear !== undefined && searchQuery !== '' && (
          <button
            aria-label={clearLabel}
            className={styles['search-clear']}
            disabled={disabled}
            onClick={onClear}
            type="button"
          >
            <Icon icon='IconCancel' color={getGlobalStyle('--color-icons-gray')} size={14} />
          </button>
        )}
        {/* Solo la consulta real se anuncia; el giro por escritura es visual. */}
        <span aria-live='polite' className={styles['search-status']}>
          {showSpinner && <span aria-hidden={loading !== true} aria-label='Buscando' className={styles['search-spinner']} role='img' />}
        </span>
      </div>
    </form>
  )
}
