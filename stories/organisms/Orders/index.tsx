'use client'

import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react'

import { createPortal } from 'react-dom'

import style from './Orders.module.css'
import { getGlobalStyle } from '../../../helpers'
import { formatNumber } from '../../../utils/numberLocale'
import { Button, Icon, StatusTag } from '../../atoms'
import { EmptyData } from '../../molecules/EmptyData'
import { NewSelect } from '../../molecules/Inputs/InputSelect.js/NewSelect'
import { AwesomeModal } from '../AwesomeModal'
import { MODAL_SIZES } from '../AwesomeModal/constanst'
import type { OrderInboxItem, OrdersProps, OrderStatusMetadata } from './types'
import { OrderCard } from './OrderCard'
import { normalizeOrderQuery, orderMatchesQuery } from './presentation'

export type * from './types'

const EMPTY_ORDERS: readonly OrderInboxItem[] = []

const ALL_STATUSES = '__all__'

function getStatusKey (
  order: OrderInboxItem
): string {
  return (
    order.statusOrder?.idStatus ??
    order.statusOrder?.name ??
    order.status ??
    ''
  )
}

export const Orders: React.FC<OrdersProps> = ({
  isOpen = false,
  orders = EMPTY_ORDERS,
  statusTypes,
  handleSetIsOpenOrder,
  handleViewOrder,
  onRefresh,
  onRetryOrder,
  onViewSession,
  onViewEmployee,
  onViewProduct,
  onViewExtra,
  onViewOption,
  linkedOwnerIds,
  onViewFinancialHistory,
  onViewSales,
  loadOrderDetails,
  loadOrderOperators,
  loadOrderAdministrative,
  zIndex = getGlobalStyle('--z-index-high')
}) => {
  const searchId = useId()
  const [mounted, setMounted] = useState(false)
  const [filter, setFilter] = useState(ALL_STATUSES)
  const [query, setQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [detailRevision, setDetailRevision] = useState(0)
  const [refreshError, setRefreshError] = useState(false)
  const refreshPending = useRef(false)
  const filterHandledEscape = useRef(false)
  const searchHandledEscape = useRef(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // The panel stays mounted while closed: a stale search must not hide the order that reopens it.
  useEffect(() => {
    if (isOpen) setQuery('')
  }, [isOpen])

  const availableStatuses = useMemo(() => {
    const catalog = new Map<
    string,
    OrderStatusMetadata
    >()

    for (const status of statusTypes ?? []) {
      const key = status.idStatus ?? status.name

      if (key != null && key !== '') catalog.set(key, status)
    }

    for (const order of orders) {
      const status = order.statusOrder
      const key = getStatusKey(order)

      if (key !== '' && !catalog.has(key)) {
        catalog.set(
          key,
          status ?? { name: order.status }
        )
      }
    }

    return Array.from(catalog.entries()).sort(
      ([, a], [, b]) =>
        (a.priority ?? Number.MAX_SAFE_INTEGER) -
        (b.priority ?? Number.MAX_SAFE_INTEGER)
    )
  }, [orders, statusTypes])

  const activeFilter = availableStatuses.some(([key]) => key === filter) ? filter : ALL_STATUSES
  const filterOptions = useMemo(() => [
    { value: ALL_STATUSES, label: 'Todos los estados' },
    ...availableStatuses.map(([value, status]) => ({ value, label: status.name ?? value }))
  ], [availableStatuses])
  const normalizedQuery = normalizeOrderQuery(query)
  const statusFilterActive = activeFilter !== ALL_STATUSES
  const activeFilterCount = (statusFilterActive ? 1 : 0) + (normalizedQuery !== '' ? 1 : 0)
  const filteredOrders = useMemo(() => orders.filter(order =>
    (activeFilter === ALL_STATUSES || getStatusKey(order) === activeFilter) &&
    orderMatchesQuery(order, normalizedQuery)
  ), [orders, activeFilter, normalizedQuery])

  const clearFilters = (): void => {
    setFilter(ALL_STATUSES)
    setQuery('')
  }

  const synchronizing = orders.filter(
    order => order.syncState === 'loading'
  ).length

  const closePanel = (): void => {
    handleSetIsOpenOrder?.(false)
  }

  const handleRefresh = async (): Promise<void> => {
    if (refreshPending.current || onRefresh === undefined) return

    refreshPending.current = true

    setRefreshing(true)
    setRefreshError(false)

    try {
      await onRefresh()
      setDetailRevision(previous => previous + 1)
    } catch {
      setRefreshError(true)
    } finally {
      refreshPending.current = false
      setRefreshing(false)
    }
  }

  if (!mounted) return null

  return createPortal(
    <AwesomeModal
      show={isOpen}
      openLateral
      useScroll
      header
      footer={false}
      title='Pedidos y ventas'
      size={MODAL_SIZES.small}
      padding={0}
      onHide={closePanel}
      zIndex={zIndex}
    >
      <div className={style.panel_content}>
        <div className={style.toolbar}>
          <div className={style.metrics} aria-live='polite'>
            <StatusTag label={`${formatNumber(orders.length)} recibidas`} size='sm' tone='success' />
            <StatusTag
              label={`${formatNumber(synchronizing)} sincronizando`}
              size='sm'
              tone={synchronizing > 0 ? 'progress' : 'expired'}
            />
          </div>

          <div className={style.filters}>
            <div
              className={style.filter_field}
              onKeyDown={event => {
                if (event.key === 'Escape' && event.defaultPrevented) filterHandledEscape.current = true
              }}
              onKeyUp={event => {
                if (event.key !== 'Escape' || !filterHandledEscape.current) return
                filterHandledEscape.current = false
                event.stopPropagation()
              }}
            >
              <NewSelect
                title='Estado de la orden'
                options={filterOptions}
                value={activeFilter}
                getOptionValue={option => option.value}
                getOptionLabel={option => option.label}
                onValueChange={(_, option) => setFilter(option?.value ?? ALL_STATUSES)}
              />
            </div>
            <div className={style.search_field}>
              <label className={style.sr_only} htmlFor={searchId}>Buscar en órdenes cargadas</label>
              <Icon icon='IconSearch' size={16} color='currentColor' />
              <input
                id={searchId}
                className={style.search_input}
                type='search'
                value={query}
                placeholder='Código, cliente o mesa'
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  // Chromium clears type=search on keydown, so the keyup alone cannot tell whether Escape had text to clear.
                  // Auto-repeat keydowns see the already-cleared field; only the first press decides.
                  if (event.key === 'Escape' && !event.repeat) searchHandledEscape.current = event.currentTarget.value !== ''
                }}
                onKeyUp={event => {
                  if (event.key !== 'Escape' || !searchHandledEscape.current) return
                  searchHandledEscape.current = false
                  event.stopPropagation()
                  setQuery('')
                }}
              />
            </div>
            {onRefresh !== undefined && (
              <Button
                aria-label='Actualizar órdenes'
                aria-busy={refreshing}
                className={style.refresh}
                disabled={refreshing}
                padding='var(--spacing-md)'
                title='Actualizar órdenes'
                type='button'
                onClick={() => { void handleRefresh() }}
              >
                <Icon icon='IconReload' color='currentColor' size={20} />
              </Button>
            )}
          </div>
          <div className={style.list_meta}>
            <h3>Órdenes recientes</h3>
            <div className={style.list_meta_end}>
              {activeFilterCount > 0 && (
                <button
                  type='button'
                  className={style.clear_filters}
                  aria-label={`Limpiar filtros (${formatNumber(activeFilterCount)} ${activeFilterCount === 1 ? 'activo' : 'activos'})`}
                  onClick={clearFilters}
                >
                  Limpiar filtros<span className={style.count} aria-hidden='true'>{formatNumber(activeFilterCount)}</span>
                </button>
              )}
              <span>
                {/* Live only for search/filter results; arrivals are already announced by the metrics. */}
                <span role='status'>
                  {activeFilterCount > 0 && `${formatNumber(filteredOrders.length)} de ${formatNumber(orders.length)} cargadas`}
                </span>
                {activeFilterCount === 0 && `${formatNumber(filteredOrders.length)} ${filteredOrders.length === 1 ? 'registro' : 'registros'}`}
              </span>
            </div>
          </div>
        </div>

        <p className={style.range_note}>
          <Icon icon='IconInfo' size={16} color='currentColor' />
          <span>
            Pedidos recibidos en este dispositivo en las últimas 24 horas (hasta 100). No es una consulta por día: para otras fechas usa{' '}
            {onViewSales !== undefined
              ? <button className={style.range_link} type='button' onClick={onViewSales}>Ventas</button>
              : <>Ventas (sin acceso a ese módulo)</>}.
          </span>
        </p>

        {refreshError && <p className={style.refresh_error} role='alert'>No se pudo actualizar. Intenta de nuevo.</p>}
        <section className={style.orders_list} aria-label='Órdenes recientes'>
          {filteredOrders.map(order => (
            <OrderCard
              key={`${order.idStore ?? ''}:${order.pCodeRef}`}
              order={order}
              revision={detailRevision}
              refreshing={refreshing}
              loadDetails={loadOrderDetails}
              loadOperators={loadOrderOperators}
              loadAdministrative={loadOrderAdministrative}
              onViewSession={onViewSession}
              onViewEmployee={onViewEmployee}
              onViewProduct={onViewProduct}
              onViewExtra={onViewExtra}
              onViewOption={onViewOption}
              linkedOwnerIds={linkedOwnerIds}
              onViewFinancialHistory={onViewFinancialHistory}
              onView={handleViewOrder}
              onRetry={onRetryOrder}
            />
          ))}
          {filteredOrders.length === 0 && (
            <div className={style.empty_state}>
              <EmptyData
                height={180}
                width={180}
                variant={orders.length === 0 ? 'sleeping' : 'surprised'}
                title={orders.length === 0
                  ? 'Todavía no hay órdenes'
                  : normalizedQuery !== '' ? 'Ninguna orden cargada coincide con la búsqueda' : 'No hay órdenes con este estado'}
                showAction={activeFilterCount > 0}
                actionLabel='Ver todas las órdenes'
                onClick={clearFilters}
              />
            </div>
          )}
        </section>
      </div>
    </AwesomeModal>,
    document.body
  )
}
