'use client'

import { getDateFormatter } from '../../../hooks/useDateFormatter'
import React, { useEffect, useRef } from 'react'

import { IconEdit, IconHistory, IconPlus, IconRestore } from '../../../assets/icons'
import styles from './styles.module.css'

export type ChangeHistoryKind = 'created' | 'updated' | 'reset'

export interface ChangeHistoryEntry {
  id: string
  /** Human label of what changed, e.g. "Impuesto por defecto". */
  label: string
  /** Section / group, e.g. "Ventas". */
  group?: string
  kind: ChangeHistoryKind
  from?: string
  to?: string
  /** ISO date. */
  at: string
}

export interface ChangeHistoryProps {
  title?: string
  entries: readonly ChangeHistoryEntry[]
  loading?: boolean
  emptyMessage?: string
  /** Formats `at`; defaults to a relative-ish local date. */
  formatDate?: (iso: string) => string
}

const KIND = {
  created: { action: 'Configurado', Icon: IconPlus, size: 20 },
  updated: { action: 'Cambiado', Icon: IconEdit, size: 16 },
  reset: { action: 'Restablecido', Icon: IconRestore, size: 20 }
}

/** Fecha y hora con la configuración regional del comercio. */
const defaultFormat = (iso: string): string => getDateFormatter().formatDateTime(iso)

function HistoryItem ({ entry, date }: { entry: ChangeHistoryEntry, date: string }): React.ReactElement {
  const { action, Icon, size } = KIND[entry.kind]
  const from = entry.kind === 'updated' ? entry.from : undefined
  const to = entry.kind === 'reset' ? undefined : entry.to
  const comparing = from !== undefined && to !== undefined

  return (
    <li className={styles.item} data-kind={entry.kind}>
      <span aria-hidden='true' className={styles.marker}>
        <Icon color='currentColor' size={size} />
      </span>
      <div className={styles.body}>
        <div className={styles.heading}>
          <strong className={styles.label}>{entry.label}</strong>
          {entry.group !== undefined && entry.group !== '' && <span className={styles.group}>{entry.group}</span>}
        </div>
        <p className={styles.change}>
          {action}{comparing && <span className={styles.srOnly}> de</span>}{' '}
          {from !== undefined && <del>{from}</del>}
          {comparing && (
            <>
              <span className={styles.srOnly}> a </span>
              <span aria-hidden='true' className={styles.arrow}> →&nbsp;</span>
            </>
          )}
          {to !== undefined && <ins className={styles.to}>{to}</ins>}
          {entry.kind === 'reset' && <span>al valor predeterminado</span>}
        </p>
        {date !== '' && <time className={styles.time} dateTime={entry.at}>{date}</time>}
      </div>
    </li>
  )
}

/** Chronological list of setting changes (audit trail). */
export const ChangeHistory: React.FC<ChangeHistoryProps> = ({
  title = 'Historial de cambios',
  entries,
  loading = false,
  emptyMessage = 'Aún no hay cambios registrados.',
  formatDate = defaultFormat
}) => {
  const listRef = useRef<HTMLOListElement>(null)
  const empty = entries.length === 0

  // SettingsPanel places the list below the form. Defer its entrance until the first scroll into view.
  useEffect(() => {
    const list = listRef.current
    if (list === null || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => {
      list.toggleAttribute('data-deferred', !entry.isIntersecting)
      if (entry.isIntersecting) observer.disconnect()
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [empty])

  return (
    <section aria-label={title} className={styles.wrapper}>
      <h2 className={styles.title}>
        <IconHistory color='currentColor' size={20} />
        {title}
      </h2>
      {empty
        ? (
          <p className={styles.state} role={loading ? 'status' : undefined}>
            {loading ? 'Cargando…' : emptyMessage}
          </p>
          )
        : (
          <ol aria-busy={loading} className={styles.list} ref={listRef} role='list'>
            {entries.map(entry => (
              <HistoryItem date={formatDate(entry.at)} entry={entry} key={entry.id} />
            ))}
          </ol>
          )}
    </section>
  )
}
