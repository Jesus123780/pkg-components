'use client'

import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'

import { Icon, Icons, Text } from '../../atoms'
import styles from './AsideSearch.module.css'

export interface AsideSearchItem {
  id: string
  label: string
  /** Módulo padre (para submódulos). */
  parent?: string
  /** Ruta sin "/" inicial o acción (`?time=true`). */
  path: string
  icon?: string
}

interface AsideSearchProps {
  open: boolean
  items: AsideSearchItem[]
  onClose: () => void
  onSelect: (item: AsideSearchItem) => void
  shortcutLabel: string
}

/** Minúsculas y sin tildes: "Configuración" ≈ "configuracion". */
export const normalizeSearch = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Filtra y ordena: primero los que empiezan por la búsqueda, luego los que la contienen. */
export const filterSearchItems = (items: AsideSearchItem[], query: string): AsideSearchItem[] => {
  const needle = normalizeSearch(query)
  if (needle === '') return items
  const scored = items.flatMap(item => {
    const label = normalizeSearch(item.label)
    const parent = normalizeSearch(item.parent ?? '')
    let score = -1
    if (label.startsWith(needle)) score = 0
    else if (label.split(/\s+/).some(word => word.startsWith(needle))) score = 1
    else if (label.includes(needle)) score = 2
    else if (parent.includes(needle)) score = 3
    return score < 0 ? [] : [{ item, score }]
  })
  return scored.sort((a, b) => a.score - b.score).map(entry => entry.item)
}

const Highlight = ({ text, query }: { text: string, query: string }): React.ReactElement => {
  const needle = normalizeSearch(query)
  const index = needle === '' ? -1 : normalizeSearch(text).indexOf(needle)
  if (index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <mark className={styles.mark}>{text.slice(index, index + needle.length)}</mark>
      {text.slice(index + needle.length)}
    </>
  )
}

/** Paleta de búsqueda del menú lateral (⌘K / Ctrl K). */
export const AsideSearch: React.FC<AsideSearchProps> = ({
  open,
  items,
  onClose,
  onSelect,
  shortcutLabel
}) => {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()
  const titleId = useId()

  const results = useMemo(() => filterSearchItems(items, query), [items, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(0)
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = overflow
    }
  }, [open])

  useEffect(() => { setActive(0) }, [query])

  // Mantiene visible la opción activa al navegar con flechas.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [active])

  if (!open || typeof document === 'undefined') return null

  const choose = (item?: AsideSearchItem): void => {
    if (item == null) return
    onClose()
    onSelect(item)
  }

  const onKeyDown = (event: React.KeyboardEvent): void => {
    const last = results.length - 1
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(current => (current >= last ? 0 : current + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(current => (current <= 0 ? last : current - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(results[active])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    } else if (event.key === 'Tab') {
      // El foco se queda en el campo: la lista se maneja con flechas.
      event.preventDefault()
    }
  }

  return createPortal(
    <div
      className={styles.overlay}
      onPointerDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        className={styles.dialog}
        onKeyDown={onKeyDown}
      >
        <span id={titleId} className={styles.srOnly}>Buscar en el menú</span>
        <div className={styles.field}>
          <Icon icon='IconSearch' size={18} color='var(--color-text-gray-light, #666)' />
          <input
            ref={inputRef}
            type='text'
            role='combobox'
            aria-expanded='true'
            aria-controls={listId}
            aria-activedescendant={results.length > 0 ? `${listId}-${active}` : undefined}
            aria-autocomplete='list'
            autoComplete='off'
            spellCheck={false}
            className={styles.input}
            placeholder='Buscar en el menú…'
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
          <kbd className={styles.kbd}>Esc</kbd>
        </div>

        <ul ref={listRef} id={listId} role='listbox' aria-label='Resultados' className={styles.list}>
          {results.length === 0 && (
            <li className={styles.empty} role='presentation'>
              <Text customSize='0.875rem' color='gray-dark'>
                Sin resultados para “{query}”
              </Text>
            </li>
          )}
          {results.map((item, index) => (
            <li
              key={item.id}
              id={`${listId}-${index}`}
              data-index={index}
              role='option'
              aria-selected={index === active}
              className={clsx(styles.option, index === active && styles.optionActive)}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(item)}
            >
              <span className={styles.optionIcon}>
                <Icon
                  icon={item.icon != null && item.icon in Icons ? item.icon : 'IconTicket'}
                  size={18}
                />
              </span>
              <span className={styles.optionText}>
                <Text customSize='0.875rem' weight={500} truncate>
                  <Highlight text={item.label} query={query} />
                </Text>
                {item.parent != null && (
                  <Text customSize='0.75rem' color='gray-dark' truncate>{item.parent}</Text>
                )}
              </span>
              {index === active && <kbd className={styles.kbd}>↵</kbd>}
            </li>
          ))}
        </ul>

        <div className={styles.footer}>
          <Text customSize='0.6875rem' color='gray-dark'>
            <kbd className={styles.kbd}>↑</kbd> <kbd className={styles.kbd}>↓</kbd> navegar
          </Text>
          <Text customSize='0.6875rem' color='gray-dark'>
            <kbd className={styles.kbd}>↵</kbd> abrir
          </Text>
          <Text customSize='0.6875rem' color='gray-dark'>
            <kbd className={styles.kbd}>{shortcutLabel}</kbd> abrir o cerrar
          </Text>
        </div>
      </div>
    </div>,
    document.body
  )
}
