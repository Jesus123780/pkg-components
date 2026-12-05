'use client'

import React, { useEffect, useMemo, useState } from 'react'

import { getGlobalStyle } from '../../../helpers'
import { useDateFormatter } from '../../../hooks/useDateFormatter'
import { Button, Icon, Tag, Text } from '../../atoms'
import { EmptyData, InputHooks, SearchBar, Skeleton } from '../../molecules'
import { MODAL_SIZES } from '../../molecules/Modal/helpers'
import { AwesomeModal } from '../../organisms/AwesomeModal'
import { amount, elapsedLabel, hasChanges, lineLimits, matchesSearch, money, sortOrders, totalsOf, withQuantity, type OrderSort } from './helpers'
import { OrderLine } from './OrderLine'
import { OrderRow, STATUS_TAG } from './OrderRow'
import styles from './pending-orders.module.css'
import type { PendingOrderProduct, PendingOrdersManagerProps, PendingOrdersRealtimeStatus } from './types'

export type {
  PendingOrderEdit,
  PendingOrderListItem,
  PendingOrderProduct,
  PendingOrdersManagerProps,
  PendingOrdersRealtimeStatus,
  PendingOrderStatus
} from './types'

const REALTIME_LABEL: Record<PendingOrdersRealtimeStatus, string> = {
  idle: 'Sin tiempo real',
  connecting: 'Conectando…',
  live: 'En vivo',
  reconnecting: 'Reconectando…'
}

const SORTS: Array<{ value: OrderSort, label: string }> = [
  { value: 'oldest', label: 'Más antiguas' },
  { value: 'newest', label: 'Recientes' },
  { value: 'total', label: 'Mayor total' }
]

/** Borrador de cantidades sobre una versión concreta de la orden. */
interface Draft { products: PendingOrderProduct[], baseVersion: number | undefined }

type Confirm = 'resume' | 'discard' | null

/**
 * Lista de espera del POS (maestro-detalle).
 *
 * - Lista: búsqueda, orden (FIFO por defecto), tiempo de espera y estado.
 * - Detalle: cada producto con base, complementos, opcionales y nota; cantidades
 *   editables como borrador (solo se guarda si cambió algo).
 * - Pie fijo: unidades, subtotal, descuento, total y «Retomar orden».
 * - Concurrencia: si otro dispositivo cambia la orden mientras se edita, se
 *   avisa y no se pisa (el servidor también lo rechaza por versión).
 * @param props Propiedades del gestor.
 * @returns Modal de la lista de espera.
 */
export const PendingOrdersManager: React.FC<PendingOrdersManagerProps> = ({
  show,
  initialOrderId,
  onHide,
  orders = [],
  totalStoredOrdersCount = 0,
  hasCurrentCart = false,
  loading = false,
  stockByProduct,
  canPersistPendingOrders = false,
  canClearPendingOrders = true,
  realtimeStatus,
  onResumePendingOrder = () => false,
  onUpdatePendingOrder = () => undefined,
  onUpdatePendingStatus = () => undefined,
  onClearPendingOrders = () => false,
  onPersistPendingOrder = async () => false,
  searchPendingOrders
}) => {
  const { formatDateIntl } = useDateFormatter()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<OrderSort>('oldest')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list')
  const [drafts, setDrafts] = useState<Record<string, Draft | undefined>>({})
  const [editingReference, setEditingReference] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error', text: string } | null>(null)
  const [now, setNow] = useState(() => Date.now())

  // El tiempo de espera avanza solo mientras el modal está abierto.
  useEffect(() => {
    if (!show) return undefined
    setNow(Date.now())
    const timer = setInterval(() => { setNow(Date.now()) }, 30_000)
    return () => { clearInterval(timer) }
  }, [show])

  useEffect(() => {
    if (!show || !initialOrderId) return
    setSearch('')
    setSelectedId(initialOrderId)
    setMobileView('detail')
  }, [show, initialOrderId])

  const visibleOrders = useMemo(() => {
    const found = searchPendingOrders !== undefined ? searchPendingOrders(search) : orders.filter(order => matchesSearch(order, search))
    return sortOrders(found, sort)
  }, [orders, search, searchPendingOrders, sort])

  // La selección se conserva por id aunque la lista cambie en tiempo real.
  const targeted = initialOrderId != null && initialOrderId === selectedId
  const selected = visibleOrders.find(order => order.id === selectedId) ?? (targeted ? null : visibleOrders[0] ?? null)
  useEffect(() => { setConfirm(null); setFeedback(null); setEditingReference(null) }, [selected?.id])

  const draft = selected !== null ? drafts[selected.id] : undefined
  const products = draft?.products ?? selected?.products ?? []
  const dirty = selected !== null && draft !== undefined && hasChanges(draft.products, selected.products)
  // Otro dispositivo guardó la orden mientras este editaba.
  const conflict = dirty && draft?.baseVersion !== undefined && selected?.version !== undefined && draft.baseVersion !== selected.version
  const totals = selected !== null ? totalsOf(products, selected) : { subtotal: 0, discount: 0, total: 0, units: 0 }
  const locked = selected?.lockedByOther === true
  // Topes en vivo: el catálogo se actualiza con cada venta y con ello estos límites.
  const limits = useMemo(
    () => selected !== null ? lineLimits(products, selected.products, stockByProduct, selected.status === 'PENDING' || selected.status === 'IN_PROGRESS') : [],
    [products, selected, stockByProduct]
  )
  const overStock = limits.some((max, index) => max !== null && amount(products[index]?.ProQuantity) > max)

  /** Ejecuta una acción bloqueando el detalle mientras responde el servidor. */
  const run = async (action: () => unknown): Promise<boolean> => {
    setBusy(true)
    setFeedback(null)
    try {
      const result = await Promise.resolve(action())
      return result !== false && result !== null && result !== undefined
    } finally {
      setBusy(false)
    }
  }

  const select = (orderId: string): void => {
    setSelectedId(orderId)
    setMobileView('detail')
  }

  /** ↑/↓ recorren la lista; Inicio/Fin saltan a los extremos. */
  const handleListKey = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (selected === null) return
    const index = visibleOrders.findIndex(order => order.id === selected.id)
    const target = event.key === 'ArrowDown'
      ? visibleOrders[Math.min(visibleOrders.length - 1, index + 1)]
      : event.key === 'ArrowUp'
        ? visibleOrders[Math.max(0, index - 1)]
        : event.key === 'Home'
          ? visibleOrders[0]
          : event.key === 'End' ? visibleOrders[visibleOrders.length - 1] : undefined
    if (target === undefined) return
    event.preventDefault()
    setSelectedId(target.id)
    requestAnimationFrame(() => { document.getElementById(`pending-order-${target.id}`)?.focus() })
  }

  const editLine = (index: number, quantity: number | null): void => {
    if (selected === null) return
    const base = draft?.products ?? selected.products
    const next = quantity === null
      ? base.filter((_, position) => position !== index)
      : base.map((product, position) => (position === index ? withQuantity(product, quantity) : product))
    setDrafts(current => ({ ...current, [selected.id]: { products: next, baseVersion: current[selected.id]?.baseVersion ?? selected.version } }))
  }

  const discardDraft = (): void => {
    if (selected === null) return
    setDrafts(current => ({ ...current, [selected.id]: undefined }))
    setFeedback(null)
  }

  const saveChanges = async (): Promise<void> => {
    if (selected === null || !dirty || conflict) return
    const saved = await run(() => onUpdatePendingOrder(selected.id, { products, total: totals.total, discountAmount: totals.discount }))
    if (saved) {
      discardDraft()
      setFeedback({ tone: 'ok', text: 'Cambios guardados. El stock se apartó de nuevo.' })
    } else {
      setFeedback({ tone: 'error', text: 'No se guardaron los cambios (por ejemplo, stock insuficiente). Tu borrador se conserva.' })
    }
  }

  const saveReference = async (value: string): Promise<void> => {
    if (selected === null) return
    const reference = value.trim()
    setEditingReference(null)
    if (reference === (selected.reference ?? '').trim()) return
    const updated = await run(() => onUpdatePendingOrder(selected.id, { reference }))
    if (!updated) setFeedback({ tone: 'error', text: 'No fue posible guardar la referencia.' })
  }

  const resume = async (replaceCurrent: boolean): Promise<void> => {
    if (selected === null) return
    if (await run(() => onResumePendingOrder(selected.id, replaceCurrent))) {
      setConfirm(null)
      onHide()
    }
  }

  const confirmAction = async (): Promise<void> => {
    if (selected === null || confirm === null) return
    if (confirm === 'resume') { await resume(true); return }
    const cancelled = await run(() => onUpdatePendingStatus(selected.id, 'CANCELLED'))
    setConfirm(null)
    if (!cancelled) setFeedback({ tone: 'error', text: 'No fue posible descartar la orden.' })
  }

  const handleClose = (): void => {
    setConfirm(null)
    setFeedback(null)
    onHide()
  }

  const statusTag = selected !== null ? STATUS_TAG[selected.status] : null
  const createdAt = selected !== null
    ? formatDateIntl(selected.createdAt, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }, { fallback: '' })
    : ''

  return (
    <AwesomeModal
      title={`Lista de espera · ${orders.length} ${orders.length === 1 ? 'orden' : 'órdenes'}`}
      show={show}
      size={MODAL_SIZES.large}
      header
      footer={false}
      customHeight='88vh'
      borderRadius={getGlobalStyle('--border-radius-xs')}
      onHide={handleClose}
      zIndex={getGlobalStyle('--z-index-high')}
    >
      <section className={styles.manager} aria-label='Órdenes en espera' data-view={mobileView}>
        {/* ---------------- Lista ---------------- */}
        <aside className={styles.sidebar} aria-label='Órdenes'>
          <div className={styles.sidebarTop}>
            <SearchBar
              key={initialOrderId ?? 'list'}
              width='100%'
              padding='0'
              placeholder='Ticket, cliente, teléfono o producto'
              handleChange={(value: string) => { setSearch(value) }}
            />
            <div className={styles.sidebarTools}>
              <div className={styles.sorts} role='radiogroup' aria-label='Ordenar órdenes'>
                {SORTS.map(option => (
                  <button
                    key={option.value}
                    type='button'
                    role='radio'
                    aria-checked={sort === option.value}
                    className={styles.sort}
                    onClick={() => { setSort(option.value) }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {realtimeStatus !== undefined && (
                <span className={styles.realtime} data-status={realtimeStatus} role='status' aria-live='polite' title='Sincronización con los demás dispositivos'>
                  <span className={styles.realtimeDot} aria-hidden='true' />
                  {REALTIME_LABEL[realtimeStatus]}
                </span>
              )}
            </div>
          </div>

          {loading && orders.length === 0
            ? <div className={styles.listSkeleton} aria-busy='true'><Skeleton height={76} numberObject={4} borderRadius={getGlobalStyle('--border-radius-md')} /></div>
            : visibleOrders.length === 0
              ? (
                <div className={styles.emptyList}>
                  <Text as='p' size='sm' weight='semibold'>{search !== '' ? 'Sin coincidencias' : 'No hay órdenes en espera'}</Text>
                  <Text as='p' size='sm' color='gray-dark'>
                    {search !== '' ? `Nada coincide con «${search}».` : 'Usa «Poner en espera» para apartar una venta.'}
                  </Text>
                </div>
                )
              : (
                <ul className={styles.list} role='listbox' aria-label='Órdenes en espera'>
                  {visibleOrders.map((order, index) => (
                    <li key={order.id} className={styles.listItem}>
                      <OrderRow order={order} selected={order.id === selected?.id} focusable={selected === null && index === 0} now={now} onSelect={select} onKeyDown={handleListKey} />
                    </li>
                  ))}
                </ul>
                )}
        </aside>

        {/* ---------------- Detalle ---------------- */}
        {selected === null
          ? (
            <div className={styles.emptyDetail}>
              {loading
                ? <Skeleton height={56} numberObject={5} borderRadius={getGlobalStyle('--border-radius-md')} />
                : (
                  <>
                    <EmptyData height={150} width={150} />
                    <Text as='p' size='md' weight='semibold'>{targeted ? 'El pedido ya no está disponible' : 'Sin orden seleccionada'}</Text>
                    {targeted
                      ? <Button onClick={() => { setSelectedId(null); setMobileView('list') }} type='button'>Volver a la lista</Button>
                      : <Text as='p' size='sm' color='gray-dark'>Las ventas en espera aparecen aquí para retomarlas desde cualquier dispositivo.</Text>}
                  </>
                  )}
            </div>
            )
          : (
            <article key={selected.id} className={styles.detail} aria-busy={busy} aria-label={`Orden ${selected.ticket}`}>
              <header className={styles.detailHeader}>
                <button type='button' className={styles.back} onClick={() => { setMobileView('list') }} aria-label='Volver a la lista'>
                  <Icon icon='IconArrowLeft' size={18} color={getGlobalStyle('--color-icons-black')} />
                </button>
                <div className={styles.detailTitle}>
                  <div className={styles.detailTitleLine}>
                    <Text as='h3' size='xl' weight='bold'>{selected.ticket}</Text>
                    {statusTag !== null && (
                      <Tag
                        label={locked ? 'La atiende otro dispositivo' : statusTag.label}
                        backgroundColor={locked ? 'secondary-light' : statusTag.background}
                        color={locked ? 'secondary' : statusTag.color}
                        variant='soft'
                        rounded='full'
                        size='sm'
                        weight='semibold'
                      />
                    )}
                  </div>
                  <span className={styles.detailMeta}>
                    {createdAt} · {elapsedLabel(selected.createdAt, now) === 'Ahora' ? 'recién puesta en espera' : `en espera hace ${elapsedLabel(selected.createdAt, now)}`}
                    {(selected.customer?.name ?? '') !== '' && ` · ${selected.customer?.name ?? ''}`}
                    {(selected.customer?.phone ?? '') !== '' && ` · ${selected.customer?.phone ?? ''}`}
                  </span>
                </div>

                {/* Referencia compacta: se edita en línea sin ocupar todo el ancho */}
                {editingReference !== null
                  ? (
                    <form className={styles.referenceEditor} onSubmit={event => { event.preventDefault(); void saveReference(editingReference) }}>
                      <InputHooks
                        name={`reference-${selected.id}`}
                        title='Referencia'
                        value={editingReference}
                        autoFocus
                        onChange={(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setEditingReference(event.target.value.slice(0, 120)) }}
                        onKeyDown={(event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => { if (event.key === 'Escape') { event.stopPropagation(); setEditingReference(null) } }}
                      />
                      <Button type='submit' primary padding='6px 12px'>Guardar</Button>
                    </form>
                    )
                  : (
                    <button
                      type='button'
                      className={styles.referenceChip}
                      disabled={locked || busy}
                      onClick={() => { setEditingReference(selected.reference ?? '') }}
                      title='Editar referencia'
                    >
                      <Icon icon='IconEdit' size={14} color={getGlobalStyle('--color-icons-gray')} />
                      {(selected.reference ?? '') !== '' ? selected.reference : 'Agregar referencia'}
                    </button>
                    )}
              </header>

              {conflict && (
                <div className={styles.banner} role='alert'>
                  <span>Esta orden cambió en otro dispositivo mientras la editabas.</span>
                  <Button padding='6px 12px' onClick={discardDraft}>Ver versión actual</Button>
                </div>
              )}

              <ul className={styles.lines} aria-label='Productos'>
                {products.map((product, index) => (
                  <OrderLine
                    key={`${selected.id}-${product.pId ?? index}-${index}`}
                    product={product}
                    disabled={locked || busy}
                    canRemove={products.length > 1}
                    max={limits[index] ?? null}
                    onQuantity={quantity => { editLine(index, quantity) }}
                    onRemove={() => { editLine(index, null) }}
                  />
                ))}
              </ul>

              {/* ---------- Pie fijo: resumen + acciones ---------- */}
              <footer className={styles.footer}>
                <dl className={styles.summary}>
                  <div><dt>{totals.units} {totals.units === 1 ? 'unidad' : 'unidades'} · Subtotal</dt><dd>{money(totals.subtotal)}</dd></div>
                  {totals.discount > 0 && <div className={styles.discount}><dt>Descuento</dt><dd>− {money(totals.discount)}</dd></div>}
                  <div className={styles.total}><dt>Total</dt><dd>{money(totals.total)}</dd></div>
                </dl>

                {feedback !== null && (
                  <p className={styles.feedback} data-tone={feedback.tone} role='status' aria-live='polite'>{feedback.text}</p>
                )}

                {confirm !== null
                  ? (
                    <div className={styles.confirm} role='alertdialog' aria-label='Confirmar acción'>
                      <div>
                        <Text as='p' size='sm' weight='semibold'>
                          {confirm === 'resume' ? 'Tienes productos en el carrito' : '¿Descartar esta orden?'}
                        </Text>
                        <Text as='p' size='sm' color='gray-dark'>
                          {confirm === 'resume'
                            ? 'Se reemplazarán por los de esta orden.'
                            : 'Se libera el stock apartado y queda registrada como cancelada. No se puede retomar.'}
                        </Text>
                      </div>
                      <div className={styles.actions}>
                        <Button padding='8px 14px' disabled={busy} onClick={() => { setConfirm(null) }}>Volver</Button>
                        <Button primary padding='8px 16px' loading={busy} disabled={busy} onClick={() => { void confirmAction() }}>
                          {confirm === 'resume' ? 'Reemplazar y retomar' : 'Descartar orden'}
                        </Button>
                      </div>
                    </div>
                    )
                  : dirty
                    ? (
                      <div className={styles.actions}>
                        <span className={styles.dirtyHint}>{overStock ? 'Ajusta las cantidades al stock disponible' : 'Cambios sin guardar'}</span>
                        <Button padding='8px 14px' disabled={busy} onClick={discardDraft}>Deshacer</Button>
                        <Button primary padding='8px 16px' loading={busy} disabled={busy || conflict || overStock || products.length === 0} onClick={() => { void saveChanges() }}>
                          Guardar cambios
                        </Button>
                      </div>
                      )
                    : (
                      <div className={styles.actions}>
                        <Button padding='8px 14px' disabled={locked || busy} onClick={() => { setConfirm('discard') }}>
                          Descartar orden
                        </Button>
                        {canPersistPendingOrders && selected.syncStatus !== 'SYNCED' && (
                          <Button padding='8px 14px' disabled={busy} onClick={() => { void run(() => onPersistPendingOrder(selected.id)) }}>Guardar en BD</Button>
                        )}
                        <Button
                          primary
                          padding='10px 20px'
                          iconName='IconArrowRight'
                          iconPosition='right'
                          loading={busy}
                          disabled={locked || busy}
                          title={locked ? 'La está atendiendo otro dispositivo' : undefined}
                          onClick={() => { if (hasCurrentCart) setConfirm('resume'); else void resume(false) }}
                        >
                          Retomar orden
                        </Button>
                      </div>
                      )}
              </footer>
            </article>
            )}

        {canClearPendingOrders && totalStoredOrdersCount > 0 && (
          <div className={styles.clearRow}>
            <Button padding='8px 14px' onClick={() => { void onClearPendingOrders() }}>Borrar órdenes locales</Button>
          </div>
        )}
      </section>
    </AwesomeModal>
  )
}
