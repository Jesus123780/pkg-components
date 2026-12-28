import { PColor } from '../../../../assets/colors'
import { IconCancel, IconSearch } from '../../../../assets/icons'
import clsx, { type ClassValue } from 'clsx'
import styles from './InputQuery.module.css'
import { useSearchActivity } from '../../../../hooks/useSearchActivity'
import { markEscapeConsumed } from '../../../../utils/overlayStack'

/** Atributos nativos (aria-label, onKeyDown, name…) se reenvían al input. */
interface IInputQuery extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'placeholder' | 'className'> {
  dataForm: {
    search: string
  }
  placeholder: string
  className?: string
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  /** Búsqueda en curso: mantiene el indicador que sustituye a la lupa. Al escribir aparece solo, sin esta prop. */
  loading?: boolean
  /** `compact`: 44 px de alto, igual que NewSelect y ReportDateRangePicker compactos (barras de filtros). */
  density?: 'default' | 'compact'
  /** Con texto escrito muestra un botón para borrarlo (el foco vuelve al campo) y Escape hace lo mismo. */
  onClear?: () => void
  /** Nombre accesible del botón de borrar. */
  clearLabel?: string
}

export const InputQuery: React.FC<IInputQuery> = ({
  dataForm = {
    search: ''
  },
  placeholder = '',
  handleChange = () => { },
  className,
  loading = false,
  density = 'default',
  onClear,
  clearLabel = 'Limpiar búsqueda',
  onKeyDown,
  ...rest
}) => {
  const showSpinner = useSearchActivity(dataForm.search, loading)
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    onKeyDown?.(event)
    if (event.key !== 'Escape' || onClear === undefined || dataForm.search === '' || event.defaultPrevented || event.nativeEvent.isComposing) return
    // Este Escape solo borra: el modal o panel que contiene el campo no debe cerrarse con la misma pulsación.
    event.preventDefault()
    event.stopPropagation()
    markEscapeConsumed()
    onClear()
  }
  return (
    <div aria-busy={loading} className={clsx(styles.searchContainer as ClassValue, className as ClassValue)} data-density={density}>
      <input
        className={styles.searchInput}
        name='search'
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        type='text'
        value={dataForm.search}
        {...rest}
      />
      {onClear !== undefined && dataForm.search !== '' && (
        <button
          aria-label={clearLabel}
          className={styles.searchClear}
          onClick={event => {
            event.currentTarget.parentElement?.querySelector('input')?.focus()
            onClear()
          }}
          type='button'
        >
          <IconCancel color='currentColor' size={14} />
        </button>
      )}
      {showSpinner
        ? <span aria-hidden={!loading} aria-label='Buscando' className={styles.searchSpinner} role='status' />
        : <IconSearch
            className={styles.searchIcon}
            color={PColor}
            size={density === 'compact' ? 18 : 20}
          />}
    </div>
  )
}
