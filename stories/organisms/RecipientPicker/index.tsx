import React from 'react'

import { ContactImportList, type ContactImportItem } from '../ContactImportList'
import styles from './styles.module.css'

export interface RecipientSourceOption {
  id: string
  label: string
  /** Shown instead of the list when the source cannot be used (e.g. no permission). */
  unavailableReason?: string
}

export interface RecipientPickerProps {
  sources: RecipientSourceOption[]
  source: string
  onSourceChange: (source: string) => void
  items: ContactImportItem[]
  selected: string[]
  onChange: (selected: string[]) => void
  selectionMode?: 'single' | 'multiple'
  maxSelected?: number
  query: string
  onQueryChange: (query: string) => void
  loading?: boolean
  /** Load failure: shown with a retry, never as an empty list. */
  error?: string | null
  onRetry?: () => void
  /** More matches exist than shown. */
  truncated?: boolean
  emptyText?: string
}

/**
 * Choose who receives a message from one of several sources (e.g. clients
 * or WhatsApp contacts). Controlled: the host loads `items` for `source` and
 * `query` (typically on the server).
 */
export const RecipientPicker = ({
  sources,
  source,
  onSourceChange,
  items,
  selected,
  onChange,
  selectionMode = 'multiple',
  maxSelected,
  query,
  onQueryChange,
  loading = false,
  error = null,
  onRetry,
  truncated = false,
  emptyText = 'No hay resultados.'
}: RecipientPickerProps) => {
  const current = sources.find(option => option.id === source)

  return (
    <div className={styles.container}>
      {sources.length > 1 && (
        <div className={styles.sources} role='group' aria-label='Origen de los destinatarios'>
          {sources.map(option => (
            <button
              key={option.id}
              type='button'
              aria-pressed={option.id === source}
              className={option.id === source ? styles.sourceActive : styles.source}
              onClick={() => { onSourceChange(option.id) }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {current?.unavailableReason
        ? <p className={styles.notice}>{current.unavailableReason}</p>
        : error
          ? (
            <div className={styles.error} role='alert'>
              <span>{error}</span>
              {onRetry && <button type='button' className={styles.retry} onClick={onRetry}>Reintentar</button>}
            </div>
            )
          : (
            <>
              <ContactImportList
                items={items}
                selected={selected}
                onChange={onChange}
                selectionMode={selectionMode}
                maxSelected={maxSelected}
                query={query}
                onQueryChange={onQueryChange}
                listLabel='Destinatarios'
                emptyText={loading ? 'Buscando…' : emptyText}
              />
              <p className={styles.status} aria-live='polite'>
                {loading ? 'Buscando…' : truncated ? `Se muestran los primeros ${items.length}. Escribe para encontrar más.` : ''}
              </p>
            </>
            )}
    </div>
  )
}
