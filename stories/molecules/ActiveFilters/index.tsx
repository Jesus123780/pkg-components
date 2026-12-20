'use client'

import React from 'react'
import { Icon } from '../../atoms'
import styles from './styles.module.css'

export interface ActiveFilterItem {
  id: string
  /** What is filtered (e.g. "Proveedor"). */
  label: string
  /** Current value, already formatted (e.g. "Distribuidora Sur"). */
  value: string
  /** Removes only this filter. Omit it for a filter that cannot be removed. */
  onRemove?: () => void
}

export interface ActiveFiltersProps {
  items: readonly ActiveFilterItem[]
  /** Restores every filter; shown with 2+ removable filters. */
  onClearAll?: () => void
  clearAllLabel?: string
  /** Accessible name of the list. Default "Filtros activos". */
  ariaLabel?: string
  className?: string
}

/**
 * Row of chips with the filters applied to a view, each one removable,
 * plus a "clear all" action. Renders nothing when there is no filter.
 *
 * @param props - See {@link ActiveFiltersProps}.
 * @returns The filter chips, or `null`.
 */
export const ActiveFilters: React.FC<ActiveFiltersProps> = ({
  items,
  onClearAll,
  clearAllLabel = 'Limpiar filtros',
  ariaLabel = 'Filtros activos',
  className
}) => {
  if (items.length === 0) return null
  const removable = items.filter((item) => item.onRemove).length
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <ul aria-label={ariaLabel} className={styles.list}>
        {items.map((item) => (
          <li className={styles.chip} key={item.id}>
            <span className={styles.chipLabel}>{item.label}:</span>
            <strong className={styles.chipValue} title={item.value}>{item.value}</strong>
            {item.onRemove != null && (
              <button
                aria-label={`Quitar filtro ${item.label}: ${item.value}`}
                className={styles.remove}
                onClick={item.onRemove}
                type='button'
              >
                <Icon color='currentColor' icon='IconCancel' size={12} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {onClearAll != null && removable > 1 && (
        <button className={styles.clearAll} onClick={onClearAll} type='button'>{clearAllLabel}</button>
      )}
    </div>
  )
}
