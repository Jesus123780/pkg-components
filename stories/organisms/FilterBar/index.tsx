'use client'

import React, { useId } from 'react'
import { CheckboxCube } from '../../atoms/Checkbox'
import { ActiveFilters, type ActiveFilterItem } from '../../molecules/ActiveFilters'
import { formatNumber } from '../../../utils/numberLocale'
import styles from './styles.module.css'

export interface FilterBarProps {
  /** Views of the list (e.g. status chips with counters). Top-left. */
  views?: React.ReactNode
  /** Independent criteria that combine with any view (e.g. "Por facturar"). Top-right. */
  toggles?: React.ReactNode
  /** Contextual actions (export, create…). After the toggles. */
  actions?: React.ReactNode
  /** Free-text search. Never wider than ~400 px so the other filters stay visible. */
  search?: React.ReactNode
  /** Selects, date pickers and other field filters, in reading order. */
  fields?: React.ReactNode
  /** Applied filters as removable chips; nothing is rendered when empty. */
  activeFilters?: readonly ActiveFilterItem[]
  /** Restores every filter. Shown by the chips row with two or more removable filters. */
  onClearAll?: () => void
  clearAllLabel?: string
  /** Number of results for the current filters; `null` while unknown. Announced politely. */
  resultCount?: number | null
  /** Text after the number. Default "resultado"/"resultados". */
  resultLabel?: (count: number) => string
  /** Shows a thin progress line while results are being fetched. */
  loading?: boolean
  /**
   * `auto`: one row when the container is wide (≥ 1180 px), two levels otherwise, one column on
   * narrow containers. `stacked` always uses two levels.
   */
  layout?: 'auto' | 'stacked'
  /** On narrow containers the search goes above the views (default: views first). */
  searchFirstWhenNarrow?: boolean
  /** Accessible name of the region. Default "Filtros". */
  ariaLabel?: string
  className?: string
}

const defaultResultLabel = (count: number): string => (count === 1 ? 'resultado' : 'resultados')

/**
 * Compact toolbar for filtering a list. It only lays out the controls it receives (views, toggles,
 * actions, search and fields) and shows the applied filters as chips with the result count: state,
 * queries and business rules stay with the caller.
 * @param props - See {@link FilterBarProps}.
 * @returns The toolbar.
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  views,
  toggles,
  actions,
  search,
  fields,
  activeFilters = [],
  onClearAll,
  clearAllLabel = 'Limpiar filtros',
  resultCount = null,
  resultLabel = defaultResultLabel,
  loading = false,
  layout = 'auto',
  searchFirstWhenNarrow = false,
  ariaLabel = 'Filtros',
  className
}) => {
  const hasMeta = activeFilters.length > 0 || resultCount !== null
  return (
    <section
      aria-busy={loading}
      aria-label={ariaLabel}
      className={[styles.bar, className].filter(Boolean).join(' ')}
      data-layout={layout}
      data-search-first={searchFirstWhenNarrow || undefined}
    >
      <span aria-hidden='true' className={styles.progress} data-active={loading} />
      <div className={styles.controls}>
        {views != null && <div className={styles.views}>{views}</div>}
        {search != null && <div className={styles.search} role='search'>{search}</div>}
        {fields != null && <div className={styles.fields}>{fields}</div>}
        {(toggles != null || actions != null) && (
          <div className={styles.end}>
            {toggles}
            {actions}
          </div>
        )}
      </div>
      {hasMeta && (
        <div className={styles.meta}>
          <ActiveFilters
            className={styles.chips}
            clearAllLabel={clearAllLabel}
            items={activeFilters}
            onClearAll={onClearAll}
          />
          {resultCount !== null && (
            <span aria-live='polite' className={styles.count}>
              {formatNumber(resultCount)} {resultLabel(resultCount)}
            </span>
          )}
        </div>
      )}
    </section>
  )
}

export interface FilterToggleProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  /** Optional counter shown after the label. */
  count?: number | null
  disabled?: boolean
  /** Why it is disabled; also shown as native tooltip. */
  disabledReason?: string
  /** Icon or mark before the label. */
  icon?: React.ReactNode
  /** Semantic color when active. Default `warning` (something pending). */
  tone?: 'warning' | 'info' | 'neutral'
}

/**
 * Independent on/off criterion for a FilterBar (e.g. "Por facturar"): the compact `CheckboxCube`
 * inside a chip, visually different from the view chips so both can be combined.
 * @param props - See {@link FilterToggleProps}.
 * @returns The toggle.
 */
export const FilterToggle: React.FC<FilterToggleProps> = ({
  label,
  checked,
  onChange,
  count = null,
  disabled = false,
  disabledReason,
  icon,
  tone = 'warning'
}) => {
  const id = useId()
  return (
    <span
      className={styles.toggle}
      data-checked={checked}
      data-disabled={disabled}
      data-tone={tone}
      title={disabled ? disabledReason : undefined}
    >
      <CheckboxCube
        checked={checked}
        disabled={disabled}
        id={`filter-toggle-${id}`}
        label={(
          <span className={styles.toggleLabel}>
            {icon}
            {label}
            {count !== null && <span className={styles.toggleCount}>{formatNumber(count)}</span>}
            {disabled && disabledReason != null && disabledReason !== '' && <span className={styles.srOnly}>. {disabledReason}</span>}
          </span>
        )}
        onChange={event => onChange(event.target.checked)}
        size='sm'
      />
    </span>
  )
}
