import React, { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'

import { getGlobalStyle } from '../../../helpers'
import { CopyToClipboard, Icon } from '../../atoms'
import { StatusTag } from '../../atoms/StatusTag'
import { ContextualEmptyState } from '../../molecules/ContextualEmptyState'
import { SearchBar } from '../../molecules/SearchBar'
import { SegmentedControl } from '../../molecules/SegmentedControl'
import { Skeleton } from '../../molecules/Skeleton'
import { AwesomeModal } from '../AwesomeModal'
import { getDateFormatter, useDateFormatter } from '../../../hooks/useDateFormatter'
import { authorizedDetail, deniedMessage, isEmail, isReleasable, matchesEntry, placesLabel, sinceLabel, tagOf, titleOf, units, validDate } from './helpers'
import styles from './styles.module.css'
import type { CommitmentLocation, CommitmentLocatorData, CommitmentsLocatorProps } from './types'

export type { CommitmentLocation, CommitmentLocatorData, CommitmentsLocatorProps } from './types'

const FILTERS = ['Mesa abierta', 'En espera', 'En curso', 'Pendiente', 'Sin acceso', 'Inconsistente']
const GROUPS = ['Mesas', 'Pedidos en espera', 'Reservas por revisar'] as const
const numberFormat = new Intl.NumberFormat('es', { maximumFractionDigits: 3 })

const DateValue = ({ value }: { value?: string | null }) => {
  const { formatDateTime } = useDateFormatter()
  const date = validDate(value)
  return date == null ? null : <time dateTime={date.toISOString()}>{formatDateTime(date)}</time>
}

const Inventory = ({ data }: { data: CommitmentLocatorData }) => {
  const items: Array<{ label: string, value?: number, hint: string }> = [
    { label: 'Disponibles', value: data.available, hint: 'Unidades libres para vender' },
    { label: 'Existencias', value: data.onHand, hint: 'Stock físico registrado' },
    // Solo si el libro de reservas difiere del total localizado; si coincide ya lo dice el titular.
    ...(data.reserved !== data.totalOutstanding ? [{ label: 'Reservadas', value: data.reserved, hint: 'Unidades que esperan mesas y pedidos' }] : []),
    // Solo cuando las hay: explican por qué lo disponible es menos que existencias − reservadas.
    ...((data.held ?? 0) > 0 ? [{ label: 'Apartadas', value: data.held, hint: 'Apartadas por daño o vencimiento' }] : [])
  ]
  return (
    <dl className={styles.stats} aria-label='Existencias del producto'>
      {items.map(item => (
        <div className={styles.stat} data-negative={item.value != null && item.value < 0 ? 'true' : undefined} key={item.label} title={item.hint}>
          <dt>{item.label}</dt>
          <dd>{item.value == null ? '—' : numberFormat.format(item.value)}</dd>
        </div>
      ))}
    </dl>
  )
}

interface CopyProps { text: string, label: string, copiedMessage: string }
const CopyAction = ({ text, label, copiedMessage }: CopyProps) => (
  <span className={styles.copy_slot}><CopyToClipboard compact showText={false} text={text} label={label} copiedMessage={copiedMessage} /></span>
)

const EntryRow = ({ entry, at, tableHref, onOpenPending, onHide }: {
  entry: CommitmentLocation, at: number, tableHref?: CommitmentsLocatorProps['tableHref'], onOpenPending?: CommitmentsLocatorProps['onOpenPending'], onHide: () => void
}) => {
  const detailsId = useId()
  const [expanded, setExpanded] = useState(false)
  const status = tagOf(entry)
  const detail = authorizedDetail(entry)
  const title = titleOf(entry)
  const since = validDate(entry.since)
  const assigned = detail?.handlers[0]
  const assignedName = assigned?.name?.trim() || 'Empleado sin nombre'
  const tableId = detail?.tableId
  const ticket = detail?.ticket
  const canOpenTable = detail != null && entry.anomaly == null && entry.source === 'TABLE' && tableId != null && tableHref != null
  const canOpenOrder = detail != null && entry.anomaly == null && entry.source === 'WAITLIST' && onOpenPending != null
  const created = validDate(detail?.createdAt)
  const updated = validDate(detail?.updatedAt)
  const hasDetails = detail != null && Boolean(detail.reference || detail.channel || created || updated || detail.handlers.length > 1 || entry.reason === 'CREATOR' || (entry.anomaly && (detail.tableName || detail.ticket)))

  return (
    <li className={styles.entry} data-anomaly={entry.anomaly != null ? 'true' : undefined}>
      <div className={styles.row}>
        <div className={styles.origin}>
          <span className={styles.entry_icon} aria-hidden='true'><Icon color='currentColor' icon={entry.anomaly != null ? 'IconWarning' : detail == null ? 'IconLock' : entry.source === 'TABLE' ? 'IconStore' : 'IconInvoice'} size={18} /></span>
          <div className={styles.identity}>
            <div className={styles.title_row}>
              <strong className={styles.entry_title} title={title}>{title}</strong>
              {ticket && entry.source === 'WAITLIST' && entry.anomaly == null && <CopyAction text={ticket} label='Copiar identificador del pedido' copiedMessage='Identificador copiado' />}
            </div>
            {detail?.customerName
              ? <p className={styles.secondary} title={detail.customerName}><span>Cliente</span> · {detail.customerName}</p>
              : entry.source === 'WAITLIST' && detail != null && <p className={styles.secondary}>Pedido en espera</p>}
          </div>
        </div>
        <p className={styles.quantity}><strong>{numberFormat.format(entry.outstanding)}</strong> <span>{entry.outstanding === 1 ? 'unidad' : 'unidades'}</span></p>
        <div className={styles.handler}>
          <span className={styles.handler_label}>Responsable: </span>
          {assigned
            ? <><span className={styles.value_text} title={assignedName}>{assignedName}</span>{isEmail(assignedName) && <CopyAction text={assignedName} label={`Copiar correo de ${assignedName}`} copiedMessage='Correo copiado' />}</>
            : <span className={styles.secondary}>{detail == null ? 'Oculto' : 'Sin asignar'}</span>}
        </div>
        <div className={styles.age}>{since && <><span className={styles.sr_only}>Desde </span><time dateTime={since.toISOString()} title={getDateFormatter().formatDateTime(since)}>{sinceLabel(entry.since, at)}</time></>}</div>
        <div className={styles.status}><StatusTag tone={status.tone} label={status.label} size='sm' /></div>
        <div className={styles.actions}>
          {canOpenTable && <Link className={styles.primary_action} href={tableHref(tableId)} onClick={onHide}>Ir a la mesa <Icon color='currentColor' icon='IconArrowRight' size={14} /></Link>}
          {canOpenOrder && <button className={styles.primary_action} type='button' onClick={() => onOpenPending(detail.sessionId)}>Abrir pedido <Icon color='currentColor' icon='IconArrowUpRight' size={14} /></button>}
          {hasDetails && <button className={styles.disclosure} type='button' aria-expanded={expanded} aria-controls={expanded ? detailsId : undefined} title={expanded ? 'Ocultar detalles' : 'Ver detalles'} onClick={() => setExpanded(value => !value)}><span className={styles.disclosure_label}>Detalles</span><Icon color='currentColor' icon='IconArrowBottom' size={14} /></button>}
        </div>
      </div>
      {(detail == null || entry.anomaly != null) && <p className={styles.denied} role='note'>{deniedMessage(entry)}</p>}
      {expanded && detail != null && <div className={styles.details} id={detailsId}>
        <dl className={styles.detail_grid}>
          {entry.anomaly && detail.tableName && <div><dt>Mesa</dt><dd>{detail.tableName}</dd></div>}
          {entry.anomaly && detail.ticket && <div><dt>Pedido</dt><dd>{detail.ticket}</dd></div>}
          {detail.reference && <div className={styles.full_row}><dt>Referencia</dt><dd>{detail.reference}</dd></div>}
          {detail.channel && <div><dt>Canal</dt><dd>{detail.channel === 'POS' ? 'Punto de venta' : detail.channel}</dd></div>}
          {created && <div><dt>Creación</dt><dd><DateValue value={detail.createdAt} /></dd></div>}
          {updated && <div><dt>Último cambio</dt><dd><DateValue value={detail.updatedAt} /></dd></div>}
          {detail.handlers.length > 1 && <div className={styles.full_row}><dt>Otros responsables</dt><dd>{detail.handlers.slice(1).map(handler => handler.name || 'Empleado sin nombre').join(', ')}</dd></div>}
        </dl>
        {entry.reason === 'CREATOR' && <p className={styles.note}>Lo mandaste a pendiente; ahora lo tiene tomado otra persona.</p>}
      </div>}
    </li>
  )
}

const LoadingSkeleton = () => (
  <div className={styles.skeleton} role='status'>
    <span className={styles.sr_only}>Consultando reservas…</span>
    <div className={styles.skeleton_summary} aria-hidden='true'><Skeleton height={32} width='min(100%, 22rem)' borderRadius='8px' /><Skeleton height={40} width='min(100%, 14rem)' borderRadius='8px' /></div>
    <Skeleton height={44} borderRadius='8px' />
    <div aria-hidden='true'><Skeleton height={72} borderRadius='8px' margin='0 0 8px' numberObject={3} /></div>
  </div>
)

type ReleaseStep = { kind: 'idle' } | { kind: 'busy', dryRun: boolean } | { kind: 'preview', released: number, message: string } | { kind: 'done', ok: boolean, message: string }
const AnomalyRelease = ({ onRelease }: { onRelease: NonNullable<CommitmentsLocatorProps['onReleaseAnomalies']> }) => {
  const [step, setStep] = useState<ReleaseStep>({ kind: 'idle' })
  const inFlight = useRef(false)
  const run = async (dryRun: boolean): Promise<void> => {
    if (inFlight.current) return
    inFlight.current = true
    setStep({ kind: 'busy', dryRun })
    try {
      const result = await onRelease(dryRun)
      if (dryRun && result.success && result.released > 0) setStep({ kind: 'preview', released: result.released, message: result.message })
      else setStep({ kind: 'done', ok: result.success, message: result.message })
    } catch {
      setStep({ kind: 'done', ok: false, message: 'No se pudo completar la operación. Actualiza las reservas antes de volver a intentarlo.' })
    } finally {
      inFlight.current = false
    }
  }
  return <section className={styles.release} aria-label='Revisión de reservas' aria-busy={step.kind === 'busy'}>
    {step.kind === 'idle' && <button className={styles.secondary_action} type='button' onClick={() => { void run(true) }}>Revisar y liberar reservas anómalas</button>}
    {step.kind === 'busy' && <p role='status'>{step.dryRun ? 'Revisando…' : 'Liberando…'}</p>}
    {step.kind === 'preview' && <><p>{step.message} Las mesas y pedidos activos no se tocan. La liberación queda en el historial de inventario.</p><div className={styles.release_actions}><button className={styles.danger_action} type='button' onClick={() => { void run(false) }}>Liberar {units(step.released)}</button><button className={styles.secondary_action} type='button' onClick={() => setStep({ kind: 'idle' })}>Cancelar</button></div></>}
    {step.kind === 'done' && <><p role={step.ok ? 'status' : 'alert'}>{step.message}</p>{!step.ok && <button className={styles.secondary_action} type='button' onClick={() => setStep({ kind: 'idle' })}>Volver a revisar</button>}</>}
  </section>
}

const LocatorContent = ({ show, productName, locator, loading = false, error = null, onRetry, tableHref, onOpenPending, onHide, now, onReleaseAnomalies, liveConnected, lastUpdatedAt }: CommitmentsLocatorProps) => {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [clock, setClock] = useState(() => now ?? Date.now())
  const [openVersion, setOpenVersion] = useState(0)
  useEffect(() => {
    if (show) { setQuery(''); setStatus(''); setOpenVersion(value => value + 1) }
  }, [show])
  useEffect(() => {
    if (!show || now != null) return undefined
    setClock(Date.now())
    const timer = setInterval(() => setClock(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [show, now])
  const at = now ?? clock
  const entries = locator?.entries ?? []
  const filtered = entries.filter(entry => matchesEntry(entry, query, status))
  const grouped = GROUPS.map((title, index) => ({ title, entries: filtered.filter(entry => index === (entry.anomaly != null ? 2 : entry.source === 'TABLE' ? 0 : 1)) })).filter(group => group.entries.length > 0)
  const total = locator?.totalOutstanding ?? 0
  const denied = locator?.deniedOutstanding ?? 0
  const fullAccess = locator?.viewerHasFullAccess ?? locator?.viewerIsSuperAdmin ?? false
  const showInventory = locator?.onHand != null && locator.managed !== false
  const firstLoad = loading && locator == null
  const liveState = error != null ? 'error' : loading ? 'loading' : liveConnected === true ? 'live' : 'idle'
  const liveLabel = error != null ? 'Actualización interrumpida' : loading ? 'Actualizando…' : liveConnected === true ? 'Se actualiza en tiempo real' : 'Datos de la última consulta'
  const showFilters = entries.length > 1 || query !== '' || status !== ''
  const canRelease = !loading && error == null && onReleaseAnomalies != null && locator?.viewerHasFullAccess === true && entries.some(isReleasable)
  const releaseKey = JSON.stringify(entries.filter(isReleasable).map(entry => [entry.key, entry.outstanding, entry.anomaly]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))))

  const statusOptions = FILTERS
    .map(option => ({ value: option, label: option, count: entries.filter(entry => tagOf(entry).label === option).length }))
    .filter(option => option.count > 0 || option.value === status)

  return <section className={styles.locator} aria-label={productName ? `Reservas de ${productName}` : 'Detalle de unidades en pedidos'}>
    <div className={styles.body} aria-busy={loading}>
      {loading && locator != null && <span className={styles.progress} aria-hidden='true' />}
      {error != null && locator != null && <div className={styles.banner} role='alert'><Icon color='currentColor' icon='IconWarning' size={18} /><p><strong>No se pudo actualizar.</strong> {error} · Mostrando los últimos datos recibidos.</p></div>}
      {locator?.inconsistent === true && <p className={styles.banner} role='alert'><Icon color='currentColor' icon='IconWarning' size={18} /> Hay más unidades apartadas que existencias. Revisa el inventario o las reservas marcadas como inconsistentes.</p>}
      {locator != null && (total > 0 || showInventory) && <div className={styles.overview}>
        {total > 0 && <div>
          <p className={styles.headline}><strong>{units(total)}</strong> {locator.managed === false ? '' : total === 1 ? 'reservada ' : 'reservadas '}en {placesLabel(entries) || 'pedidos'}</p>
          {denied > 0 && <p className={styles.secondary}>{units(denied)} sin acceso</p>}
        </div>}
        {showInventory && <Inventory data={locator} />}
      </div>}
      {firstLoad && <LoadingSkeleton />}
      {error != null && locator == null && <ContextualEmptyState layout='stacked' appearance='plain' tone='error' icon='IconWarning' title='No se pudieron consultar las reservas' description={error} actions={onRetry ? [{ id: 'retry', label: 'Reintentar', onClick: onRetry, disabled: loading, variant: 'primary' }] : []} />}
      {!firstLoad && error == null && locator == null && <ContextualEmptyState layout='stacked' appearance='plain' icon='IconBoxes' title='Todavía no hay datos de reservas.' />}
      {locator != null && error == null && entries.length === 0 && <ContextualEmptyState layout='stacked' appearance='plain' icon='IconBoxes' title='Ya no hay unidades de este producto en pedidos.' />}
      {showFilters && <div className={styles.filters}>
        <SearchBar ariaLabel='Buscar pedido' formAriaLabel='Buscar en las reservas' placeholder='Buscar mesa, pedido o responsable' padding='0' value={query} handleChange={setQuery} loading={loading} onClear={() => setQuery('')} />
        {(statusOptions.length > 1 || status !== '') && <SegmentedControl variant='chips' size='sm' ariaLabel='Estado' value={status} onChange={setStatus} options={[{ value: '', label: 'Todos', count: entries.length }, ...statusOptions]} />}
      </div>}
      {entries.length > 0 && filtered.length === 0 && <ContextualEmptyState layout='stacked' appearance='plain' icon='IconSearch' title='Ningún pedido coincide con la búsqueda y el estado.' actions={[{ id: 'clear', label: 'Limpiar filtros', onClick: () => { setQuery(''); setStatus('') } }]} />}
      {filtered.length > 0 && <div className={styles.table}>
        <div className={styles.columns} aria-hidden='true'><span>Origen</span><span>Unidades</span><span>Responsable</span><span>Desde</span><span>Estado</span><span /></div>
        {grouped.map(group => <div className={styles.group} key={group.title}>{grouped.length > 1 && <h3>{group.title}</h3>}<ul className={styles.list} aria-label={group.title}>{group.entries.map(entry => <EntryRow key={entry.key} entry={entry} at={at} tableHref={tableHref} onOpenPending={onOpenPending} onHide={onHide} />)}</ul></div>)}
      </div>}
      {canRelease && onReleaseAnomalies && <AnomalyRelease key={`${openVersion}:${releaseKey}`} onRelease={onReleaseAnomalies} />}
    </div>
    {locator != null && <footer className={styles.footer}><div className={styles.connection}><span className={styles.live} data-state={liveState} aria-live='polite'>{liveLabel}</span>{validDate(lastUpdatedAt) && <span>Última lectura: <DateValue value={lastUpdatedAt} /></span>}{fullAccess && entries.length > 0 && <span>Ves todos los pedidos de la tienda</span>}</div>{onRetry && <button className={styles.secondary_action} type='button' onClick={onRetry} disabled={loading}><span className={loading ? styles.spinning : styles.refresh_icon}><Icon color='currentColor' icon='IconReload' size={16} /></span> Actualizar</button>}</footer>}
  </section>
}

/** En teléfonos el modal ocupa toda la pantalla. */
const useIsPhone = (): boolean => {
  const [isPhone, setIsPhone] = useState(false)
  useEffect(() => {
    const media = window.matchMedia?.('(max-width: 640px)')
    if (media == null) return undefined
    const sync = (): void => setIsPhone(media.matches)
    sync()
    media.addEventListener?.('change', sync)
    return () => media.removeEventListener?.('change', sync)
  }, [])
  return isPhone
}

export const CommitmentsLocator: React.FC<CommitmentsLocatorProps> = props => {
  const isPhone = useIsPhone()
  return (
    <AwesomeModal title={props.productName || 'Producto'} subtitle='Unidades en pedidos: dónde están y quién las atiende' titleIcon={<Icon color='currentColor' icon='IconBoxes' size={24} />} customHeight='auto' fullscreen={isPhone} show={props.show} size={styles.modal_size} header footer={false} borderRadius={getGlobalStyle('--border-radius-md')} onHide={props.onHide} zIndex={getGlobalStyle('--z-index-high')}>
      <LocatorContent key={props.productName ?? ''} {...props} />
    </AwesomeModal>
  )
}
