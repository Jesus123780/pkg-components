'use client'

import React from 'react'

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

const KIND_LABEL: Record<ChangeHistoryKind, string> = {
  created: 'Configurado',
  updated: 'Cambiado',
  reset: 'Restablecido'
}

const defaultFormat = (iso: string): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

/** Chronological list of setting changes (audit trail). */
export const ChangeHistory: React.FC<ChangeHistoryProps> = ({
  title = 'Historial de cambios',
  entries,
  loading = false,
  emptyMessage = 'Aún no hay cambios registrados.',
  formatDate = defaultFormat
}) => (
  <section aria-label={title} className={styles.wrapper}>
    <h2 className={styles.title}>{title}</h2>
    {loading && entries.length === 0
      ? <p className={styles.muted} role='status'>Cargando…</p>
      : entries.length === 0
        ? <p className={styles.muted}>{emptyMessage}</p>
        : (
          <ol className={styles.list}>
            {entries.map(entry => (
              <li className={styles.item} data-kind={entry.kind} key={entry.id}>
                <span aria-hidden='true' className={styles.dot} />
                <div className={styles.body}>
                  <div className={styles.row}>
                    <strong className={styles.label}>{entry.label}</strong>
                    {entry.group && <span className={styles.group}>{entry.group}</span>}
                    <time className={styles.time} dateTime={entry.at}>{formatDate(entry.at)}</time>
                  </div>
                  <p className={styles.change}>
                    <span className={styles.kind}>{KIND_LABEL[entry.kind]}</span>
                    {entry.kind === 'updated' && entry.from !== undefined && (
                      <><del className={styles.from}>{entry.from}</del><span aria-hidden='true'> → </span></>
                    )}
                    {entry.to !== undefined && entry.kind !== 'reset' && <ins className={styles.to}>{entry.to}</ins>}
                    {entry.kind === 'reset' && <span className={styles.muted}>al valor predeterminado</span>}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          )}
  </section>
)
