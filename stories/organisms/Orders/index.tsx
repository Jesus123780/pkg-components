'use client'

import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react'
import { createPortal } from 'react-dom'

import { getGlobalStyle } from '../../../helpers'
import { formatNumber } from '../../../utils/numberLocale'
import { Button, Icon, StatusTag } from '../../atoms'
import { SearchBar } from '../../molecules'
import { EmptyData } from '../../molecules/EmptyData'
import { NewSelect } from '../../molecules/Inputs/InputSelect.js/NewSelect'
import { AwesomeModal } from '../AwesomeModal'
import { MODAL_SIZES } from '../AwesomeModal/constanst'
import { OrderCard } from './OrderCard'
import style from './Orders.module.css'
import {
  normalizeOrderQuery,
  orderMatchesQuery
} from './presentation'
import type {
  OrderInboxItem,
  OrdersProps,
  OrderStatusMetadata
} from './types'

export { paymentMethodIcon } from './presentation'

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

  /**
   * Reset the search when the panel opens.
   * Prevents stale queries from hiding incoming orders.
   */
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      searchHandledEscape.current = false
      filterHandledEscape.current = false
    }
  }, [isOpen])

  /**
   * Builds the status catalog from configured statuses
   * and statuses found in the available orders.
   */
  const availableStatuses = useMemo(() => {
    const catalog = new Map<
    string,
    OrderStatusMetadata
    >()

    for (const status of statusTypes ?? []) {
      const key = status.idStatus ?? status.name

      if (key != null && key !== '') {
        catalog.set(key, status)
      }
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

  const activeFilter = availableStatuses.some(
    ([key]) => key === filter
  )
    ? filter
    : ALL_STATUSES

  const filterOptions = useMemo(() => [
    {
      value: ALL_STATUSES,
      label: 'Todos los estados'
    },
    ...availableStatuses.map(([value, status]) => ({
      value,
      label: status.name ?? value
    }))
  ], [availableStatuses])

  const normalizedQuery = normalizeOrderQuery(query)

  const statusFilterActive =
    activeFilter !== ALL_STATUSES

  const activeFilterCount =
    (statusFilterActive ? 1 : 0) +
    (normalizedQuery !== '' ? 1 : 0)

  /**
   * Filters the orders already loaded in the device.
   * No additional backend requests are required.
   */
  const filteredOrders = useMemo(() => {
    return orders.filter(order =>
      (
        activeFilter === ALL_STATUSES ||
        getStatusKey(order) === activeFilter
      ) &&
      orderMatchesQuery(order, normalizedQuery)
    )
  }, [
    orders,
    activeFilter,
    normalizedQuery
  ])

  const synchronizing = useMemo(() => {
    return orders.filter(
      order => order.syncState === 'loading'
    ).length
  }, [orders])
  /**
   * Resets all active filters.
   */
  const clearFilters = (): void => {
    setFilter(ALL_STATUSES)
    setQuery('')
  }

  /**
   * Updates the controlled SearchBar value.
   */
  const handleSearchChange = (value: string): void => {
    setQuery(value)
  }

  /**
   * Clears the search and restores focus to the input.
   */
  const clearSearch = (): void => {
    setQuery('')

    document.getElementById(searchId)?.focus()
  }

  /**
   * First Escape clears the search.
   * A subsequent Escape can close the modal.
   *
   * Keyboard events are handled by the wrapper because
   * SearchBar does not expose keyboard event props.
   */
  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ): void => {
    if (event.key !== 'Escape') return

    if (!event.repeat) {
      searchHandledEscape.current = query !== ''
    }

    if (!searchHandledEscape.current) return

    event.preventDefault()
    event.stopPropagation()

    if (!event.repeat) {
      setQuery('')
    }
  }

  /**
   * Prevents the Escape keyup from closing the modal
   * after the search has already been cleared.
   */
  const handleSearchKeyUp = (
    event: React.KeyboardEvent<HTMLDivElement>
  ): void => {
    if (
      event.key !== 'Escape' ||
      !searchHandledEscape.current
    ) return

    searchHandledEscape.current = false

    event.preventDefault()
    event.stopPropagation()
  }

  const closePanel = (): void => {
    searchHandledEscape.current = false
    filterHandledEscape.current = false

    handleSetIsOpenOrder?.(false)
  }

  /**
   * Refreshes available orders and invalidates
   * the cached details revision.
   */
  const handleRefresh = async (): Promise<void> => {
    if (
      refreshPending.current ||
      onRefresh === undefined
    ) return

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

        {/* Order metrics */}

        <div className={style.toolbar}>
          <div
            aria-live='polite'
            className={style.metrics}
          >
            <StatusTag
              label={`${formatNumber(orders.length)} recibidas`}
              size='sm'
              tone='success'
            />

            <StatusTag
              label={`${formatNumber(synchronizing)} sincronizando`}
              size='sm'
              tone={
                synchronizing > 0
                  ? 'progress'
                  : 'expired'
              }
            />
          </div>

          {/* Search and filters */}

          <div className={style.filters}>

            {/* Status filter */}

            <div
              className={style.filter_field}
              onKeyDown={event => {
                if (
                  event.key === 'Escape' &&
                  event.defaultPrevented
                ) {
                  filterHandledEscape.current = true
                }
              }}
              onKeyUp={event => {
                if (
                  event.key !== 'Escape' ||
                  !filterHandledEscape.current
                ) return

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
                onValueChange={(_, option) => {
                  setFilter(
                    option?.value ?? ALL_STATUSES
                  )
                }}
              />
            </div>

            {/* SearchBar */}

            <div
              className={style.search_field}
              onKeyDownCapture={handleSearchKeyDown}
              onKeyUpCapture={handleSearchKeyUp}
            >
              <SearchBar
                inputId={searchId}
                value={query}
                width='100%'
                padding='0'
                margin='0'
                placeholder='Código, cliente o mesa'
                ariaLabel='Buscar pedidos y ventas'
                formAriaLabel='Búsqueda de órdenes recientes'
                handleChange={handleSearchChange}
                onClear={clearSearch}
                clearLabel='Limpiar búsqueda de órdenes'
              />

            {onRefresh !== undefined && (
              <Button
                aria-label='Actualizar órdenes'
                aria-busy={refreshing}
                className={style.refresh}
                disabled={refreshing}
                padding='var(--spacing-md)'
                title='Actualizar órdenes'
                type='button'
                onClick={() => {
                  void handleRefresh()
                }}
              >
                <Icon
                  icon='IconReload'
                  color='currentColor'
                  size={20}
                />
              </Button>
            )}
            </div>

            {/* Refresh */}

          </div>

          {/* Results metadata */}

          <div className={style.list_meta}>
            <h3>Órdenes recientes</h3>

            <div className={style.list_meta_end}>
              {activeFilterCount > 0 && (
                <button
                  type='button'
                  className={style.clear_filters}
                  aria-label={`Limpiar filtros (${formatNumber(
                    activeFilterCount
                  )} ${
                    activeFilterCount === 1
                      ? 'activo'
                      : 'activos'
                  })`}
                  onClick={clearFilters}
                >
                  Limpiar filtros

                  <span
                    className={style.count}
                    aria-hidden='true'
                  >
                    {formatNumber(activeFilterCount)}
                  </span>
                </button>
              )}

              <span>
                {/* Announce filtered results only. */}

                <span role='status'>
                  {activeFilterCount > 0 &&
                    `${formatNumber(
                      filteredOrders.length
                    )} de ${formatNumber(
                      orders.length
                    )} cargadas`}
                </span>

                {activeFilterCount === 0 &&
                  `${formatNumber(
                    filteredOrders.length
                  )} ${
                    filteredOrders.length === 1
                      ? 'registro'
                      : 'registros'
                  }`}
              </span>
            </div>
          </div>
        </div>

        {/* Date range information */}

        <p className={style.range_note}>
          <Icon
            icon='IconInfo'
            size={16}
            color='currentColor'
          />

          <span>
            Pedidos recibidos en este dispositivo en las
            últimas 24 horas (hasta 100). No es una consulta
            por día: para otras fechas usa{' '}

            {onViewSales !== undefined
              ? (
                <button
                  className={style.range_link}
                  type='button'
                  onClick={onViewSales}
                >
                  Ventas
                </button>
                )
              : (
                <>Ventas (sin acceso a ese módulo)</>
                )}.
          </span>
        </p>

        {/* Refresh error */}

        {refreshError && (
          <p
            className={style.refresh_error}
            role='alert'
          >
            No se pudo actualizar. Intenta de nuevo.
          </p>
        )}

        {/* Orders list */}

        <section
          className={style.orders_list}
          aria-label='Órdenes recientes'
        >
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

          {/* Empty state */}

          {filteredOrders.length === 0 && (
            <div className={style.empty_state}>
              <EmptyData
                height={180}
                width={180}
                variant={
                  orders.length === 0
                    ? 'sleeping'
                    : 'surprised'
                }
                title={
                  orders.length === 0
                    ? 'Todavía no hay órdenes'
                    : normalizedQuery !== ''
                      ? 'Ninguna orden cargada coincide con la búsqueda'
                      : 'No hay órdenes con este estado'
                }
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
