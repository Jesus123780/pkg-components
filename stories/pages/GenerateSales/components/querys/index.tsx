import React from 'react'
import type { SortOption } from '../../../../molecules/Sorter'
import { Button } from '../../../../atoms'
import { FilterConfigsViewer, type FilterSelection } from './FilterConfigsViewer'
import styles from './styles.module.css'

export interface Sort {
  field: string
  direction: 'asc' | 'desc'
}

interface QueryProps {
  sort: Sort
  setSort: (value: Sort) => void
  fields: SortOption[]
  dataFilter?: Array<import('./FilterConfigsViewer').FilterTabDef>
  /** Controlled selection passed down from the parent. */
  selection?: FilterSelection
  onSelectionChange?: (selection: FilterSelection) => void
  /** Resets the viewer selection when changed from false to true. */
  clearTrigger?: boolean
  loadingFilter?: boolean
  errorFilter?: Error | null
  /** Applies the current selection and closes the filter modal. */
  onApplyFilters?: (selection: FilterSelection) => void
  /** Clears all selected filters and reloads the unfiltered product list. */
  onClearFilters?: () => void
  /** Number of filters currently applied. */
  totalActiveFilters?: number
}

/** Filter modal content with a scrollable body and persistent action footer. */
export const Query: React.FC<QueryProps> = ({
  dataFilter,
  selection = {},
  onSelectionChange,
  clearTrigger = false,
  loadingFilter = false,
  errorFilter = null,
  onApplyFilters,
  onClearFilters,
  totalActiveFilters = 0
}) => (
  <div className={styles.query}>
    <FilterConfigsViewer
      showEmptyMessage={false}
      error={errorFilter}
      loading={loadingFilter}
      tabs={dataFilter ?? []}
      selection={selection}
      onSelectionChange={onSelectionChange}
      clearTrigger={clearTrigger}
    />

    <div className={styles.footer}>
      <Button
        type='button'
        neutral
        className={styles.footerAction}
        disabled={totalActiveFilters === 0}
        onClick={() => onClearFilters?.()}
      >
        Limpiar
      </Button>
      <Button
        type='button'
        primary
        className={styles.footerAction}
        onClick={() => onApplyFilters?.(selection)}
      >
        {totalActiveFilters > 0
          ? `Aplicar filtros (${totalActiveFilters})`
          : 'Aplicar filtros'}
      </Button>
    </div>
  </div>
)
