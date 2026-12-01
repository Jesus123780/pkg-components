'use client'

import React, { useEffect, useMemo, useState } from 'react'

import { numberFormat } from '../../../utils'
import { Icon } from '../../atoms/Icon'
import { StatusTag } from '../../atoms/StatusTag'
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

/** Shown on tables whose tab another employee handles (no amounts or times reach the viewer). */
export const RESTRICTED_LABEL = 'Atendida por otro empleado'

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
  const occupiedTotal = summary.occupied + summary.paymentPending
  const counts: Record<FloorStatus | 'ALL', number> = {
    ALL: summary.total, AVAILABLE: summary.available, OCCUPIED: summary.occupied, PAYMENT_PENDING: summary.paymentPending, INACTIVE: summary.inactive
  }

  return (
    <section className={styles.floor} aria-label='Salón'>
      <div className={styles.toolbar}>
        <dl className={styles.summary}>
          <div className={`${styles.kpi} ${styles.kpi_occupancy}`}>
            <span className={styles.kpiIcon} aria-hidden='true'><Icon icon='IconChart' size={18} color='currentColor' style={{ cursor: 'inherit' }} /></span>
            <dt>Ocupación</dt>
            <dd>
              <span className={styles.kpiValue}>{summary.occupancy}%</span>
              <span className={styles.meter} aria-hidden='true'><span style={{ width: `${summary.occupancy}%` }} /></span>
              <span className={styles.kpiHint}>{occupiedTotal} de {summary.active} activas</span>
            </dd>
          </div>
          <div className={`${styles.kpi} ${styles.kpi_occupied}`}>
            <span className={styles.kpiIcon} aria-hidden='true'><Icon icon='IconChair' size={18} color='currentColor' style={{ cursor: 'inherit' }} /></span>
            <dt>Ocupadas</dt>
            <dd>
              <span className={styles.kpiValue}>{occupiedTotal}</span>
              <span className={styles.kpiHint}>{summary.available} {summary.available === 1 ? 'disponible' : 'disponibles'}</span>
            </dd>
          </div>
          <div className={`${styles.kpi} ${styles.kpi_pending}`}>
            <span className={styles.kpiIcon} aria-hidden='true'><Icon icon='IconDollar' size={18} color='currentColor' style={{ cursor: 'inherit' }} /></span>
            <dt>Por cobrar</dt>
            <dd>
              <span className={styles.kpiValue}>{summary.paymentPending}</span>
              <span className={styles.kpiHint}>{summary.paymentPending === 0 ? 'Sin cuentas pendientes' : numberFormat(summary.paymentPendingAmount)}</span>
            </dd>
          </div>
          <div className={`${styles.kpi} ${styles.kpi_guests}`}>
            <span className={styles.kpiIcon} aria-hidden='true'><Icon icon='IconUser' size={18} color='currentColor' style={{ cursor: 'inherit' }} /></span>
            <dt>Comensales</dt>
            <dd>
              <span className={styles.kpiValue}>{summary.guests}</span>
              <span className={styles.kpiHint}>{occupiedTotal === 0 ? 'Salón libre' : `en ${occupiedTotal} ${occupiedTotal === 1 ? 'mesa' : 'mesas'}`}</span>
            </dd>
          </div>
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
              {filter.value === 'ALL'
                ? (
                  <span className={styles.chipAll}>
                    {filter.label}
                    <span className={styles.chipCount}>{counts[filter.value]}</span>
                  </span>
                  )
                : (
                  <StatusTag
                    tone={STATUS_META[filter.value].tone}
                    label={<>{filter.label}<span className={styles.chipCount}>{counts[filter.value]}</span></>}
                  />
                  )}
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
              const restricted = table.restricted === true && session == null
              // Joined to another table's tab: it shows the group, not a second copy of its balance.
              const linked = table.linkedTo ?? null

              return (
                <li key={table.tableId}>
                  <button
                    type='button'
                    className={`${styles.card} ${styles[`card_${table.status}`]} ${restricted ? styles.restricted : ''} ${selectedTableId === table.tableId ? styles.selected : ''}`}
                    onClick={() => onSelect(table)}
                    aria-pressed={selectedTableId === table.tableId}
                    aria-label={`${table.tableName}, ${meta.label}${linked != null ? `, unida a ${linked.tableName}` : ''}${restricted ? `, ${RESTRICTED_LABEL}` : ''}${session != null && linked == null ? `, ${session.guests ?? 0} comensales, saldo ${numberFormat(pending)}` : ''}`}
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
                    <StatusTag className={styles.status} label={meta.label} size='sm' tone={meta.tone} />
                    {linked != null
                      ? (
                        <span className={`${styles.meta} ${styles.linkedNote}`}>
                          <Icon icon='IconChair' size={12} color='currentColor' style={{ cursor: 'inherit' }} />
                          Unida a {linked.tableName}
                        </span>
                        )
                      : session != null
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
                        : restricted
                          ? (
                          <span className={`${styles.meta} ${styles.restrictedNote}`}>
                            <Icon icon='IconLock' size={12} color='currentColor' style={{ cursor: 'inherit' }} />
                            {RESTRICTED_LABEL}
                          </span>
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
