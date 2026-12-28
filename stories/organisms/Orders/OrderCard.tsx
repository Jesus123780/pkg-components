'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { Button, CopyToClipboard, Icon, StatusTag, Text } from '../../atoms'
import type { StatusTone } from '../../atoms/StatusTag'
import { Options } from '../../molecules/Acordion'
import { useDateFormatter } from '../../../hooks/useDateFormatter'
import type {
  OrderAdministrativeDetail,
  OrderCommercialDetail,
  OrderInboxItem,
  OrdersProps
} from './types'
import { PAYMENT_STATES } from './types'
import { OrderProductList } from '../OrderProductDetail'
import { NumberFormat } from '../../atoms/NumberFormat'
import { formatNumber } from '../../../utils/numberLocale'
import { OrderFinancials } from './OrderFinancials'
import { channelIcon, paymentMethodIcon } from './presentation'
import style from './Orders.module.css'

const STATUS_TONES: Record<string, StatusTone> = {
  ESPERA: 'pending',
  PENDIENTE: 'pending',
  ACEPTADA: 'progress',
  'EN PROCESO': 'progress',
  'EN PREPARACIÓN': 'progress',
  LISTOS: 'submitted',
  'EN CAMINO': 'submitted',
  CONCLUIDA: 'success',
  ENTREGADA: 'success',
  RECHAZADA: 'failed',
  CANCELADA: 'failed',
  DEVUELTAS: 'review'
}

const REFUND_STATES: Record<string, { label: string, tone: StatusTone }> = {
  NOT_REFUNDED: { label: 'Sin devoluciones', tone: 'success' },
  PARTIALLY_REFUNDED: { label: 'Devolución parcial', tone: 'refunded' },
  FULLY_REFUNDED: { label: 'Devolución total', tone: 'refunded' },
  REFUND_PENDING: { label: 'Devolución pendiente', tone: 'pending' },
  REVIEW_REQUIRED: { label: 'Devolución por revisar', tone: 'review' }
}

interface Props {
  order: OrderInboxItem
  revision: number
  refreshing: boolean
  loadDetails?: OrdersProps['loadOrderDetails']
  loadOperators?: OrdersProps['loadOrderOperators']
  loadAdministrative?: OrdersProps['loadOrderAdministrative']
  onView?: OrdersProps['handleViewOrder']
  onRetry?: OrdersProps['onRetryOrder']
  onViewSession?: OrdersProps['onViewSession']
  onViewEmployee?: OrdersProps['onViewEmployee']
  onViewProduct?: OrdersProps['onViewProduct']
  onViewExtra?: OrdersProps['onViewExtra']
  onViewOption?: OrdersProps['onViewOption']
  linkedOwnerIds?: OrdersProps['linkedOwnerIds']
  onViewFinancialHistory?: OrdersProps['onViewFinancialHistory']
  /** Tarjeta seleccionada: dibuja el contorno animado (también se activa con el foco dentro de la tarjeta). */
  selected?: boolean
}

/**
 * Orientación del contenedor para el recorrido del contorno animado. Se mide con ResizeObserver: una container
 * query no aplica a los pseudo-elementos del propio contenedor y la orientación exige contención en ambos ejes.
 * @param ref - Contenedor observado.
 * @returns 'horizontal' si es más ancho que alto; si no, 'vertical'.
 */
const useShape = (ref: React.RefObject<HTMLElement | null>): 'horizontal' | 'vertical' => {
  const [shape, setShape] = useState<'horizontal' | 'vertical'>('vertical')
  useEffect(() => {
    const element = ref.current
    if (element === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setShape(width > height ? 'horizontal' : 'vertical')
    })
    observer.observe(element)
    return () => { observer.disconnect() }
  }, [ref])
  return shape
}

export const OrderCard = React.memo(function OrderCard ({
  order,
  revision,
  refreshing,
  loadDetails,
  loadOperators,
  loadAdministrative,
  onView,
  onRetry,
  onViewSession,
  onViewEmployee,
  onViewProduct,
  onViewExtra,
  onViewOption,
  linkedOwnerIds,
  onViewFinancialHistory,
  selected = false
}: Props): React.ReactElement {
  const cardRef = useRef<HTMLElement>(null)
  const shape = useShape(cardRef)
  const id = useId()
  const { formatDateTime } = useDateFormatter()
  const [expanded, setExpanded] = useState(false)
  const [administrative, setAdministrative] = useState(false)
  const [detail, setDetail] = useState<{ value: OrderCommercialDetail, version: string } | null>(
    null
  )
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const version = `${order.updatedAt ?? ''}:${revision}`
  const [administrativeDetail, setAdministrativeDetail] =
    useState<OrderAdministrativeDetail | null>(null)
  const hasCollections =
    order.cashPaymentEvidence?.some(
      (payment) => payment.direction === 'COLLECTION' && payment.status === 'CONFIRMED'
    ) === true
  const canViewEmployee = onViewEmployee !== undefined

  useEffect(() => {
    setAdministrativeDetail(null)
    if (!administrative) return
    const request =
      loadAdministrative !== undefined
        ? loadAdministrative(order.pCodeRef)
        : hasCollections && loadOperators !== undefined
          ? loadOperators(order.pCodeRef).then((operators) => ({ operators, attendant: null }))
          : undefined
    if (request === undefined) return
    let current = true
    void request
      .then((value) => {
        if (current) setAdministrativeDetail(value)
      })
      .catch(() => {
        // Older servers still show the operator name from the realtime order.
      })
    return () => {
      current = false
    }
  }, [
    administrative,
    hasCollections,
    loadOperators,
    loadAdministrative,
    order.pCodeRef,
    version,
    canViewEmployee
  ])

  useEffect(() => {
    if (!expanded || refreshing || loadDetails === undefined) return
    let current = true
    setLoadingDetail(true)
    setDetailError(false)
    void loadDetails(order.pCodeRef, version)
      .then((value) => {
        if (current) setDetail({ value, version })
      })
      .catch(() => {
        if (current) setDetailError(true)
      })
      .finally(() => {
        if (current) setLoadingDetail(false)
      })
    return () => {
      current = false
    }
  }, [expanded, loadDetails, order.pCodeRef, version, attempt, refreshing])

  const summary = detail?.version === version ? detail.value.summary : order.commercial
  const date = order.createdAt ?? order.pDatCre ?? order.receivedAt
  const syncing = order.syncState === 'loading'
  const failed = order.syncState === 'error'
  const operationalStatus = order.statusOrder?.name ?? order.status
  const statusLabel =
    operationalStatus ??
    (failed ? 'Sin sincronizar' : syncing ? 'Sincronizando' : 'Estado no disponible')
  const state = order.statusOrder?.state
  const tone =
    failed && operationalStatus === undefined
      ? 'failed'
      : state === 4
        ? 'success'
        : state === 5
          ? 'failed'
          : (STATUS_TONES[statusLabel.toLocaleUpperCase('es')] ?? 'review')
  const collections = (order.cashPaymentEvidence ?? []).filter(
    (payment) => payment.direction === 'COLLECTION' && payment.status === 'CONFIRMED'
  )
  const sessions = Array.from(
    new Map(collections.map((payment) => [payment.sessionId, payment])).values()
  )
  const operatorDetails = new Map(administrativeDetail?.operators.map((row) => [row.id, row]))
  const attendant = administrativeDetail?.attendant
  const operators = new Map(
    collections
      .filter((payment) => Boolean(payment.actorId ?? payment.actorName))
      .map(
        (payment) =>
          [
            payment.actorId != null ? `user:${payment.actorId}` : `name:${payment.actorName}`,
            payment
          ] as const
      )
  )
  const methods = Array.from(new Set(collections.map((payment) => payment.methodNameSnapshot)))
  const paymentState =
    summary?.paymentState != null ? PAYMENT_STATES[summary.paymentState] : undefined
  // Read from the backend states only: the card never infers a refund from amounts.
  const refundKind: 'FULL' | 'PARTIAL' | null =
    summary?.paymentState === 'FULLY_REFUNDED' || summary?.refundStatus === 'FULLY_REFUNDED'
      ? 'FULL'
      : summary?.paymentState === 'PARTIALLY_REFUNDED' ||
          summary?.refundStatus === 'PARTIALLY_REFUNDED'
        ? 'PARTIAL'
        : null
  // A corrected sale was refunded only internally: nothing here may read as money returned to the customer.
  const corrected = summary?.corrected === true && refundKind === 'FULL'
  // Terminal financial outcomes lead the card: the order was concluded, but the money did not stay.
  const financialOutcome: { key: string, label: string, tone: StatusTone } | null =
    refundKind === 'FULL'
      ? { key: 'FULLY_REFUNDED', ...(corrected ? { label: 'Corregida', tone: 'expired' as const } : { label: 'Devuelta', tone: 'refunded' as const }) }
      : summary?.paymentState === 'CANCELLED'
        ? { key: 'CANCELLED', label: 'Cancelada', tone: 'failed' }
        : null
  // The operational state stays visible (secondary) unless it already says the same thing.
  const showOperationalSecondary =
    financialOutcome !== null &&
    statusLabel.toLocaleLowerCase('es').normalize('NFD').replace(/[̀-ͯ]/g, '') !==
      financialOutcome.label.toLocaleLowerCase('es')
  const products = detail?.value.products
  const hasConfirmedRefund = !corrected && summary?.confirmedRefund != null && Number(summary.confirmedRefund) > 0
  const operationalLabel = statusLabel.charAt(0).toLocaleUpperCase('es') + statusLabel.slice(1).toLocaleLowerCase('es')

  const renderOperator = (name: string, employeeId?: string | null): React.ReactElement => {
    const identity = (
      <>
        <span aria-hidden='true'>
          <Icon icon='IconUser' size={14} color='currentColor' />
        </span>
        <Text as='span' size='sm' color='inherit' breakWord>
          {name}
        </Text>
      </>
    )
    return employeeId != null && employeeId !== '' && onViewEmployee !== undefined
      ? (
      <button
        type='button'
        className={style.order_operator_profile}
        aria-label={`Ver perfil de ${name}`}
        onClick={() => onViewEmployee(employeeId)}
      >
        {identity}
      </button>
        )
      : (
      <span className={style.order_operator_identity}>{identity}</span>
        )
  }

  const updatedAt =
    order.updatedAt != null &&
    order.updatedAt !== date &&
    Number.isFinite(Date.parse(order.updatedAt))
      ? order.updatedAt
      : null
  const counts = [
    summary?.productCount != null
      ? `${formatNumber(summary.productCount)} ${summary.productCount === 1 ? 'producto' : 'productos'}`
      : null,
    summary?.units != null
      ? `${formatNumber(summary.units)} ${summary.units === 1 ? 'unidad' : 'unidades'}`
      : null
  ]
    .filter((value): value is string => value !== null)
    .join(' · ')
  const registers = sessions.map((session) => session.registerName ?? 'Caja registrada')
  const hasMeta =
    summary?.orderType != null ||
    summary?.table != null ||
    methods.length > 0 ||
    registers.length > 0 ||
    summary?.client != null
  const hasStateTags =
    paymentState !== undefined ||
    summary?.refundStatus != null ||
    summary?.refundPending === true ||
    (!corrected && (summary?.returnedUnits ?? 0) > 0) ||
    showOperationalSecondary

  return (
    <article
      ref={cardRef}
      className={style.order_card}
      data-selected={selected ? 'true' : undefined}
      data-shape={shape}
      aria-label={`Venta ${order.pCodeRef}`}
      aria-busy={syncing}
    >
      <header className={style.card_head}>
        <div className={style.card_header}>
          <div className={style.card_identity}>
            <div className={style.reference_row}>
              <Text
                as='h3'
                size='md'
                font='semibold'
                className={style.reference}
                title={`#${order.pCodeRef}`}
                breakWord
              >
                #{order.pCodeRef}
              </Text>
              <CopyToClipboard
                compact
                showText={false}
                text={order.pCodeRef}
                label={`Copiar código de venta ${order.pCodeRef}`}
                copiedMessage='Código copiado'
              />
            </div>
          </div>
          {financialOutcome !== null
            ? (
            <StatusTag
              className={style.order_status}
              label={financialOutcome.label}
              tone={financialOutcome.tone}
              size='sm'
              title={`${financialOutcome.label} · Pedido ${statusLabel}`}
            />
              )
            : (
            <StatusTag
              className={style.order_status}
              label={statusLabel}
              tone={tone}
              size='sm'
              title={order.statusOrder?.description ?? statusLabel}
            />
              )}
        </div>
        <p className={style.facts}>
          <time dateTime={date}>{formatDateTime(date, { fallback: 'Fecha no disponible' })}</time>
          {counts !== '' && <span className={style.fact_counts}>{counts}</span>}
        </p>
      </header>
      <div className={style.summary}>
        <div className={style.total_block}>
          {summary?.total != null && (
            <Text as='p' size='sm' color='gray-dark' className={style.total_caption}>
              {refundKind !== null || financialOutcome !== null
                ? 'Venta original'
                : 'Total de la venta'}
            </Text>
          )}
          {summary?.total != null
            ? (
            <Text
              as='p'
              size='2xl'
              font='bold'
              // Con un resultado financiero terminal, el importe original es contexto: tamaño medio y atenuado.
              className={`${style.total} ${financialOutcome !== null ? style.total_original : ''}`}
            >
              <NumberFormat
                value={summary.total}
                currency={summary.currency}
                hideZeroCents={false}
              />
            </Text>
              )
            : syncing
              ? (
            <span className={style.skeleton} aria-label='Consultando total' />
                )
              : (
            <Text as='p' size='md' color='gray-dark'>
              Total no disponible
            </Text>
                )}
          {hasConfirmedRefund && financialOutcome !== null && (
            <div className={style.refund_hero}>
              <Text as='p' size='sm' color='gray-dark' className={style.total_caption}>
                Devuelto
              </Text>
              <Text as='p' size='2xl' font='bold' className={style.total}>
                <NumberFormat
                  value={summary?.confirmedRefund}
                  currency={summary?.currency}
                  hideZeroCents={false}
                />
              </Text>
            </div>
          )}
          {hasConfirmedRefund && financialOutcome === null && (
            <Text as='p' size='sm' color='gray-dark' className={style.refunded_amount}>
              Devuelto{' '}
              <NumberFormat
                value={summary?.confirmedRefund}
                currency={summary?.currency}
                hideZeroCents={false}
              />
            </Text>
          )}
          {corrected && (
            <Text as='p' size='sm' color='gray-dark' className={style.refunded_amount}>
              Se registró de nuevo con lo correcto
            </Text>
          )}
          {!corrected && !hasConfirmedRefund && refundKind === 'FULL' && (
            // El resumen no trae el monto (p. ej. reembolso por cancelación): no se calcula a partir del total.
            <Text as='p' size='sm' color='gray-dark' className={style.refunded_amount}>
              {onViewFinancialHistory !== undefined
                ? (
                <>
                  Consulta el monto devuelto en el{' '}
                  <button
                    type='button'
                    className={style.inline_link}
                    onClick={() => onViewFinancialHistory(order.pCodeRef)}
                  >
                    historial financiero
                  </button>
                </>
                  )
                : 'Monto devuelto no disponible en el resumen'}
            </Text>
          )}
        </div>
        {hasStateTags && (
          <div className={style.state_tags}>
            {showOperationalSecondary && (
              <StatusTag
                // «Pedido:» evita la discordancia de género con estados como CONCLUIDA y se lee como contexto.
                label={`Pedido: ${operationalLabel}`}
                tone='expired'
                hideIcon
                size='sm'
                className={style.state_quiet}
                title={order.statusOrder?.description ?? statusLabel}
              />
            )}
            {paymentState !== undefined && summary?.paymentState !== financialOutcome?.key && (
              <StatusTag
                label={paymentState.label}
                tone={paymentState.tone}
                size='sm'
                // El cobro completo es el caso normal: se lee como texto para no competir con el estado del pedido.
                className={summary?.paymentState === 'PAID' ? style.state_quiet : undefined}
                title={`Pago: ${paymentState.label}`}
              />
            )}
            {summary?.refundStatus != null &&
              REFUND_STATES[summary.refundStatus] !== undefined &&
              REFUND_STATES[summary.refundStatus].label !== paymentState?.label &&
              summary.refundStatus !== financialOutcome?.key && (
                <StatusTag
                  label={REFUND_STATES[summary.refundStatus].label}
                  tone={REFUND_STATES[summary.refundStatus].tone}
                  size='sm'
                />
            )}
            {summary?.refundPending === true && summary.refundStatus == null && (
              <StatusTag label='Devolución pendiente' tone='review' size='sm' />
            )}
            {!corrected && summary?.returnedUnits != null && summary.returnedUnits > 0 && (
              <StatusTag
                label={`${formatNumber(summary.returnedUnits)} devueltas`}
                tone='review'
                size='sm'
              />
            )}
          </div>
        )}
      </div>
      {hasMeta && (
        <ul className={style.meta} aria-label='Datos de la venta'>
          {summary?.orderType != null && (
            <li title={summary.orderType}>
              <Icon icon={channelIcon(summary.orderType)} size={14} color='currentColor' />
              <span>{summary.orderType}</span>
            </li>
          )}
          {summary?.table != null && (
            <li title={summary.table}>
              <Icon icon='IconChair' size={14} color='currentColor' />
              <span>{summary.table}</span>
            </li>
          )}
          {methods.length > 0 && (
            <li title={methods.join(', ')}>
              <Icon icon={paymentMethodIcon(methods[0])} size={14} color='currentColor' />
              <span>{methods.join(', ')}</span>
            </li>
          )}
          {registers.length > 0 && (
            <li title={registers.join(', ')}>
              <Icon icon='IconCashRegister' size={14} color='currentColor' />
              <span>{registers.join(', ')}</span>
            </li>
          )}
          {summary?.client != null && (
            <li className={style.client} title={`Cliente: ${summary.client}`}>
              <Icon icon='IconUser' size={14} color='currentColor' />
              <span className={style.client_name}>
                <span className={style.sr_only}>Cliente: </span>
                {summary.client}
              </span>
            </li>
          )}
        </ul>
      )}
      {failed && (
        <div className={style.sync_error} role='status'>
          {operationalStatus !== undefined && (
            <StatusTag label='Sin sincronizar' tone='failed' size='sm' />
          )}
          <span className={style.sr_only}>La última actualización falló.</span>
          {onRetry !== undefined && (
            <Button
              className={style.text_button}
              type='button'
              onClick={() => {
                void onRetry(order.pCodeRef)
              }}
            >
              Reintentar
            </Button>
          )}
        </div>
      )}
      <div className={style.disclosures}>
        <Options
          variant='ghost'
          density='compact'
          motion
          index={`products-${id}`}
          label='Productos del pedido'
          icon='IconShopping'
          active={expanded}
          handleClick={() => setExpanded((previous) => !previous)}
          className={style.disclosure}
        >
          <div className={style.commercial_detail} aria-busy={loadingDetail}>
            {loadingDetail && products === undefined && (
              <div className={style.product_skeleton} role='status' aria-label='Cargando productos'>
                <span className={style.skeleton} />
                <span className={style.skeleton} />
                <span className={style.skeleton} />
              </div>
            )}
            {detailError && (
              <div className={style.detail_error} role='alert'>
                <p>No pudimos cargar los productos.</p>
                <Button type='button' onClick={() => setAttempt((previous) => previous + 1)}>
                  Reintentar productos
                </Button>
              </div>
            )}
            {products !== undefined && (
              <OrderProductList
                variant='compact'
                products={products}
                currency={summary?.currency}
                onOpenProduct={onViewProduct}
                onOpenExtra={onViewExtra}
                onOpenOption={onViewOption}
              />
            )}
            {loadDetails === undefined && (
              <p className={style.secondary}>Consulta los productos en el detalle de la orden.</p>
            )}
            {detail?.value.financial !== undefined
              ? (
              <OrderFinancials financial={detail.value.financial} currency={summary?.currency} />
                )
              : (
                  summary != null && (
                <dl className={style.financial_breakdown}>
                  {summary.discount != null && Number(summary.discount) > 0 && (
                    <div>
                      <dt>Descuentos</dt>
                      <dd>
                        <NumberFormat
                          value={summary.discount}
                          currency={summary.currency}
                          sign='deduction'
                          hideZeroCents={false}
                        />
                      </dd>
                    </div>
                  )}
                  {summary.taxIncluded != null && Number(summary.taxIncluded) > 0 && (
                    <div>
                      <dt>Impuestos incluidos</dt>
                      <dd>
                        <NumberFormat
                          value={summary.taxIncluded}
                          currency={summary.currency}
                          hideZeroCents={false}
                        />
                      </dd>
                    </div>
                  )}
                  {summary.taxAdded != null && Number(summary.taxAdded) > 0 && (
                    <div>
                      <dt>Impuestos adicionales</dt>
                      <dd>
                        <NumberFormat
                          value={summary.taxAdded}
                          currency={summary.currency}
                          hideZeroCents={false}
                        />
                      </dd>
                    </div>
                  )}
                </dl>
                  )
                )}
            {summary?.note != null && <p className={style.product_note}>{summary.note}</p>}
          </div>
        </Options>
        <Options
          variant='ghost'
          density='compact'
          motion
          index={`admin-${id}`}
          label='Atención, cobro y caja'
          icon='IconInfo'
          active={administrative}
          handleClick={() => setAdministrative((previous) => !previous)}
          className={`${style.disclosure} ${style.administrative}`}
        >
          {/* Tres grupos por proximidad: personas, dinero y caja, seguimiento. Etiquetas en columna fija. */}
          <div className={style.admin}>
            <dl className={style.admin_group} aria-label='Personas'>
              {attendant != null && (
                <div>
                  <dt>Atendió</dt>
                  <dd>
                    <div className={style.order_operator}>
                      {renderOperator(
                        attendant.name?.trim() !== ''
                          ? (attendant.name?.trim() ?? 'Empleado registrado')
                          : 'Empleado registrado',
                        attendant.employeeId
                      )}
                      <StatusTag
                        className={style.role_tag}
                        label={attendant.role === 'SUPERADMIN' ? 'SUPERADMIN' : 'Empleado'}
                        tone={attendant.role === 'SUPERADMIN' ? 'submitted' : 'success'}
                        hideIcon
                        size='sm'
                      />
                    </div>
                  </dd>
                </div>
              )}
              <div>
                <dt>Cobró</dt>
                <dd className={style.order_operators}>
                  {operators.size === 0
                    ? <span className={style.muted}>Sin información de cobro</span>
                    : Array.from(operators, ([key, operator]) => {
                      const resolved = operatorDetails.get(operator.id)
                      const employeeName = canViewEmployee
                        ? resolved?.actorEmployeeName?.trim()
                        : undefined
                      const name =
                          [employeeName, operator.actorName?.trim()].find(
                            (value) => value != null && value !== ''
                          ) ?? 'Operador registrado'
                      const employeeId = resolved?.actorEmployeeId
                      const actorRole = resolved?.actorRole
                      const isOwner = actorRole === 'SUPERADMIN'
                      const linkedOwner =
                          isOwner &&
                          operator.actorId != null &&
                          linkedOwnerIds?.includes(operator.actorId) === true
                      return (
                          <div key={key} className={style.order_operator}>
                            {renderOperator(name, employeeId)}
                            <StatusTag
                              className={style.role_tag}
                              label={
                                linkedOwner
                                  ? 'Dueño vinculado'
                                  : isOwner
                                    ? 'SUPERADMIN'
                                    : actorRole === 'EMPLOYEE'
                                      ? 'Empleado'
                                      : 'Rol no disponible'
                              }
                              title='Relación actual con el comercio'
                              hideIcon
                              size='sm'
                              tone={
                                isOwner
                                  ? 'submitted'
                                  : actorRole === 'EMPLOYEE'
                                    ? 'success'
                                    : 'expired'
                              }
                            />
                          </div>
                      )
                    })}
                </dd>
              </div>
            </dl>
            <dl className={style.admin_group} aria-label='Pago y caja'>
              {methods.length > 0 && (
                <div>
                  <dt>Pago</dt>
                  <dd>{methods.join(', ')}</dd>
                </div>
              )}
              {sessions.length === 0 && (
                <div>
                  <dt>Caja</dt>
                  <dd className={style.muted}>
                    {order.cashPaymentEvidence == null
                      ? 'Información no disponible'
                      : 'Sin cobro registrado en caja'}
                  </dd>
                </div>
              )}
              {sessions.map((session) => (
                <div key={session.sessionId}>
                  <dt>Caja</dt>
                  <dd className={style.session}>
                    <span className={style.session_register}>{session.registerName ?? 'Caja registrada'}</span>
                    {onViewSession !== undefined
                      ? (
                      <button
                        className={style.detail_link}
                        type='button'
                        title={`Sesión ${session.sessionId}`}
                        onClick={() => onViewSession(session.sessionId, session.registerId)}
                      >
                        <Icon icon='time' size={14} color='currentColor' />
                        {session.sessionOpenedAt != null
                          ? (
                          <span>
                            Sesión del <span className={style.nowrap}>{formatDateTime(session.sessionOpenedAt)}</span>
                          </span>
                            )
                          : `Sesión ${session.sessionId}`}
                      </button>
                        )
                      : (
                      <span>Sesión {session.sessionId}</span>
                        )}
                    <span className={style.technical_id}>
                      <span className={style.technical_id_text} title={session.sessionId}>
                        ID {session.sessionId}
                      </span>
                      <CopyToClipboard
                        compact
                        showText={false}
                        text={session.sessionId}
                        label={`Copiar identificador de la sesión ${session.sessionId}`}
                        copiedMessage='Identificador copiado'
                      />
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            {(updatedAt != null ||
              hasConfirmedRefund ||
              (summary?.pendingRefund != null && Number(summary.pendingRefund) > 0) ||
              (summary?.cancelledRefundCount != null && summary.cancelledRefundCount > 0) ||
              summary?.refundVerified === false) && (
              <dl className={style.admin_group} aria-label='Seguimiento'>
                {updatedAt != null && (
                  <div>
                    <dt>Actualizada</dt>
                    <dd className={style.nowrap}>{formatDateTime(updatedAt)}</dd>
                  </div>
                )}
                {hasConfirmedRefund && (
                  <div>
                    <dt>Devolución confirmada</dt>
                    <dd className={style.amount}>
                      <NumberFormat
                        value={summary.confirmedRefund}
                        currency={summary.currency}
                        hideZeroCents={false}
                      />
                    </dd>
                  </div>
                )}
                {summary?.pendingRefund != null && Number(summary.pendingRefund) > 0 && (
                  <div>
                    <dt>Devolución pendiente</dt>
                    <dd className={style.amount}>
                      <NumberFormat
                        value={summary.pendingRefund}
                        currency={summary.currency}
                        hideZeroCents={false}
                      />
                    </dd>
                  </div>
                )}
                {summary?.cancelledRefundCount != null && summary.cancelledRefundCount > 0 && (
                  <div>
                    <dt>Solicitudes de devolución canceladas</dt>
                    <dd className={style.amount}>
                      <span>
                        {formatNumber(summary.cancelledRefundCount)}
                        {summary.cancelledRefund != null && (
                          <>
                            {' '}
                            ·{' '}
                            <NumberFormat
                              value={summary.cancelledRefund}
                              currency={summary.currency}
                              hideZeroCents={false}
                            />
                          </>
                        )}
                      </span>
                    </dd>
                  </div>
                )}
                {summary?.refundVerified === false && (
                  <div>
                    <dt>Conciliación de devoluciones</dt>
                    <dd>
                      <StatusTag label='Requiere revisión' tone='review' size='sm' />
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </Options>
      </div>
      {(onView !== undefined || onViewFinancialHistory !== undefined) && (
        <footer className={style.actions}>
          {onViewFinancialHistory !== undefined && (
            <button
              className={style.action}
              type='button'
              onClick={() => onViewFinancialHistory(order.pCodeRef)}
            >
              <Icon icon='IconHistory' size={14} color='currentColor' />
              Historial financiero
            </button>
          )}
          {onView !== undefined && (
            <button
              className={`${style.action} ${style.action_primary}`}
              type='button'
              onClick={() => onView(order.pCodeRef)}
            >
              Ver orden
              <Icon icon='IconArrowUpRight' size={14} color='currentColor' />
            </button>
          )}
        </footer>
      )}
    </article>
  )
})
