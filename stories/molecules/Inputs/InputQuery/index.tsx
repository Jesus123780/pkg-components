import { PColor } from '../../../../assets/colors'
import { IconSearch } from '../../../../assets/icons'
import clsx, { type ClassValue } from 'clsx'
import styles from './InputQuery.module.css'
import { useSearchActivity } from '../../../../hooks/useSearchActivity'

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
  ...rest
}) => {
  const showSpinner = useSearchActivity(dataForm.search, loading)
  return (
    <div aria-busy={loading} className={clsx(styles.searchContainer as ClassValue, className as ClassValue)} data-density={density}>
      <input
        className={styles.searchInput}
        name='search'
        onChange={handleChange}
        placeholder={placeholder}
        type='text'
        value={dataForm.search}
        {...rest}
      />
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
