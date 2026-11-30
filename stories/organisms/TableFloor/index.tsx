'use client'

import React, { useEffect, useMemo, useState } from 'react'

import { numberFormat } from '../../../utils'
import { Icon } from '../../atoms/Icon'
import { SearchBar } from '../../molecules/SearchBar'
import { Skeleton } from '../../molecules/Skeleton'
import { elapsedLabel, floorSummary, type FloorStatus, type FloorTableView, groupFloor, STATUS_META } from './helpers'
import styles from './styles.module.css'

export * from './helpers'

export interface TableFloorProps {
  tables: FloorTableView[]
  loading?: boolean
  error?: string | null
  selectedTableId?: string | null
  onSelect: (table: FloorTableView) => void
  onRetry?: () => void
  /** Optional actions shown next to the title (e.g. "Configurar mesas"). */
  actions?: React.ReactNode
}

const FILTERS: Array<{ value: FloorStatus | 'ALL', label: string }> = [
  { value: 'ALL', label: 'Todas' },
  { value: 'AVAILABLE', label: 'Disponibles' },
  { value: 'OCCUPIED', label: 'Ocupadas' },
  { value: 'PAYMENT_PENDING', label: 'Por cobrar' },
  { value: 'INACTIVE', label: 'Inactivas' }
]

/** Re-renders elapsed times every 30 s without refetching anything. */
const useNow = (interval = 30_000): number => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(timer)
  }, [interval])

  return now
}

/**
 * Operational floor: tables grouped by section with their derived status,
 * guests, elapsed time and balance. Pure presentation (data and realtime come
 * from the container). Each table is a keyboard-accessible button.
 */
export const TableFloor: React.FC<TableFloorProps> = ({ tables, loading = false, error = null, selectedTableId, onSelect, onRetry, actions }) => {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<FloorStatus | 'ALL'>('ALL')
  const now = useNow()
  const summary = useMemo(() => floorSummary(tables), [tables])
  const groups = useMemo(() => groupFloor(tables, { search, status }), [tables, search, status])
  const counts: Record<FloorStatus | 'ALL', number> = {
    ALL: summary.total, AVAILABLE: summary.available, OCCUPIED: summary.occupied, PAYMENT_PENDING: summary.paymentPending, INACTIVE: summary.inactive
  }

  return (
    <section className={styles.floor} aria-label='Salón'>
      <div className={styles.toolbar}>
        <dl className={styles.summary}>
          <div><dt>Ocupación</dt><dd>{summary.occupancy}%</dd></div>
          <div><dt>Ocupadas</dt><dd>{summary.occupied + summary.paymentPending}</dd></div>
          <div><dt>Por cobrar</dt><dd>{summary.paymentPending}</dd></div>
          <div><dt>Comensales</dt><dd>{summary.guests}</dd></div>
        </dl>
        {actions != null && <div className={styles.actions}>{actions}</div>}
      </div>

      <div className={styles.filters}>
        <div className={styles.chips} role='radiogroup' aria-label='Filtrar por estado'>
          {FILTERS.map(filter => (
            <button
              key={filter.value}
              type='button'
              role='radio'
              aria-checked={status === filter.value}
              className={`${styles.chip} ${status === filter.value ? styles.chipActive : ''}`}
              onClick={() => setStatus(filter.value)}
            >
              {filter.label}
              <span className={styles.chipCount}>{counts[filter.value]}</span>
            </button>
          ))}
        </div>
        <div className={styles.search}>
          <SearchBar placeholder='Buscar mesa o sección' handleChange={value => setSearch(value)} />
        </div>
      </div>

      {loading && (
        <div className={styles.grid} aria-busy='true'>
          {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} height={132} />)}
        </div>
      )}

      {!loading && error != null && (
        <div className={styles.state} role='alert'>
          <Icon icon='IconError' size={28} color='var(--color-icons-primary)' />
          <p>{error}</p>
          {onRetry != null && <button type='button' className={styles.retry} onClick={onRetry}>Reintentar</button>}
        </div>
      )}

      {!loading && error == null && tables.length === 0 && (
        <div className={styles.state}>
          <Icon icon='IconStore' size={28} color='var(--color-icons-gray)' />
          <p>Aún no hay mesas configuradas.</p>
        </div>
      )}

      {!loading && error == null && tables.length > 0 && groups.length === 0 && (
        <div className={styles.state}><p>Ninguna mesa coincide con el filtro.</p></div>
      )}

      {!loading && error == null && groups.map(group => (
        <div key={group.section} className={styles.section}>
          <h2 className={styles.sectionTitle}>
            {group.section}
            <span className={styles.sectionCount}>{group.tables.length} {group.tables.length === 1 ? 'mesa' : 'mesas'}</span>
          </h2>
          <ul className={styles.grid}>
            {group.tables.map(table => {
              const meta = STATUS_META[table.status]
              const session = table.session
              const pending = session != null ? Number(session.pendingTotal) : 0

              return (
                <li key={table.tableId}>
                  <button
                    type='button'
                    className={`${styles.card} ${styles[`card_${table.status}`]} ${selectedTableId === table.tableId ? styles.selected : ''}`}
                    onClick={() => onSelect(table)}
                    aria-pressed={selectedTableId === table.tableId}
                    aria-label={`${table.tableName}, ${meta.label}${session != null ? `, ${session.guests ?? 0} comensales, saldo ${numberFormat(pending)}` : ''}`}
                  >
                    <span className={styles.cardHeader}>
                      <span className={styles.cardName}>{table.tableName}</span>
                      {table.seats != null && (
                        <span className={styles.seats} title='Capacidad'>
                          <Icon icon='IconUser' size={12} color='var(--color-icons-gray)' style={{ cursor: 'inherit' }} />
                          {table.seats}
                        </span>
                      )}
                    </span>
                    <span className={`${styles.status} ${styles[`status_${table.status}`]}`}>
                      <Icon icon={meta.icon} size={14} style={{ cursor: 'inherit' }} />
                      {meta.label}
                    </span>
                    {session != null
                      ? (
                        <>
                          <span className={styles.amount}>{numberFormat(pending)}</span>
                          <span className={styles.meta}>
                            <span>{elapsedLabel(session.openedAt, now)}</span>
                            <span aria-hidden='true'>·</span>
                            <span>{session.guests ?? 0} pers.</span>
                            <span aria-hidden='true'>·</span>
                            <span>{session.orderCount} {session.orderCount === 1 ? 'pedido' : 'pedidos'}</span>
                          </span>
                        </>
                        )
                      : <span className={styles.meta}>{table.status === 'INACTIVE' ? 'Desactivada' : 'Lista para atender'}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
