import React, { useId, useMemo, useState } from 'react'

import styles from './styles.module.css'

export interface ContactImportItem {
  id: string
  label: string
  /** Secondary line (e.g. the phone). */
  detail: string
  /** Short tag such as "Solo chat". */
  tag?: string
  /** Not selectable (e.g. already a client); `disabledReason` explains why. */
  disabled?: boolean
  disabledReason?: string
}

export interface ContactImportListProps {
  items: ContactImportItem[]
  selected: string[]
  onChange: (selected: string[]) => void
  /** Upper bound of the selection; extra items are not selected. */
  maxSelected?: number
  searchLabel?: string
  emptyText?: string
  /** `single`: one item at a time (radio); `multiple` (default): checklist. */
  selectionMode?: 'single' | 'multiple'
  /**
   * Controlled search (e.g. filtered on the server): the list shows `items`
   * as given. Without it the list filters `items` locally.
   */
  query?: string
  onQueryChange?: (query: string) => void
  /** Accessible name of the list. */
  listLabel?: string
}

const normalize = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Searchable checklist to choose which contacts to import. Disabled items
 * stay visible (with their reason) but can never be selected.
 */
export const ContactImportList = ({
  items,
  selected,
  onChange,
  maxSelected,
  searchLabel = 'Buscar por nombre o número',
  emptyText = 'No hay contactos para mostrar.',
  selectionMode = 'multiple',
  query: controlledQuery,
  onQueryChange,
  listLabel = 'Contactos'
}: ContactImportListProps) => {
  const searchId = useId()
  const radioName = useId()
  const [localQuery, setLocalQuery] = useState('')
  const controlled = controlledQuery !== undefined
  const query = controlled ? controlledQuery : localQuery
  const setQuery = (value: string): void => {
    if (controlled) onQueryChange?.(value)
    else setLocalQuery(value)
  }
  const single = selectionMode === 'single'
  const chosen = useMemo(() => new Set(selected), [selected])

  const visible = useMemo(() => {
    const term = normalize(query.trim())
    if (controlled || !term) return items
    const digits = term.replace(/\D/g, '')
    return items.filter(item => normalize(item.label).includes(term) || (digits !== '' && item.detail.replace(/\D/g, '').includes(digits)))
  }, [items, query])

  const selectable = visible.filter(item => item.disabled !== true)
  const allVisibleSelected = selectable.length > 0 && selectable.every(item => chosen.has(item.id))
  const limitReached = maxSelected !== undefined && chosen.size >= maxSelected

  const toggle = (id: string): void => {
    if (single) { onChange([id]); return }
    if (chosen.has(id)) { onChange(selected.filter(value => value !== id)); return }
    if (limitReached) return
    onChange([...selected, id])
  }

  const toggleVisible = (): void => {
    if (allVisibleSelected) {
      const hide = new Set(selectable.map(item => item.id))
      onChange(selected.filter(id => !hide.has(id)))
      return
    }
    const next = [...selected]
    for (const item of selectable) {
      if (maxSelected !== undefined && next.length >= maxSelected) break
      if (!chosen.has(item.id)) next.push(item.id)
    }
    onChange(next)
  }

  return (
    <div className={styles.container}>
      <label htmlFor={searchId} className={styles.searchLabel}>{searchLabel}</label>
      <input
        id={searchId}
        type='search'
        className={styles.search}
        value={query}
        onChange={event => { setQuery(event.target.value) }}
        placeholder='Ej. Ana o 300 123'
      />
      {!single && <div className={styles.summary}>
        <label className={styles.selectAll}>
          <input type='checkbox' checked={allVisibleSelected} disabled={selectable.length === 0} onChange={toggleVisible} />
          <span>{query.trim() ? 'Seleccionar los resultados' : 'Seleccionar todos'} ({selectable.length})</span>
        </label>
        <span aria-live='polite' className={limitReached ? styles.countLimit : styles.count}>
          {chosen.size} seleccionados{maxSelected !== undefined ? ` de máx. ${maxSelected}` : ''}
        </span>
      </div>}
      {visible.length === 0
        ? <p className={styles.empty}>{emptyText}</p>
        : (
          <ul className={styles.list} aria-label={listLabel}>
            {visible.map(item => {
              const checked = chosen.has(item.id)
              const blocked = item.disabled === true || (!single && !checked && limitReached)
              return (
                <li key={item.id} className={item.disabled === true ? styles.rowDisabled : styles.row}>
                  <label className={styles.rowLabel}>
                    <input
                      type={single ? 'radio' : 'checkbox'}
                      name={single ? radioName : undefined}
                      checked={checked}
                      disabled={blocked}
                      onChange={() => { toggle(item.id) }}
                    />
                    <span className={styles.text}>
                      <span className={styles.name}>{item.label}</span>
                      <span className={styles.detail}>{item.detail}</span>
                    </span>
                    {item.disabled === true && item.disabledReason && <span className={styles.badgeMuted}>{item.disabledReason}</span>}
                    {item.disabled !== true && item.tag && <span className={styles.badge}>{item.tag}</span>}
                  </label>
                </li>
              )
            })}
          </ul>
          )}
    </div>
  )
}
