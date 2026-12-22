import React, { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'

import { getGlobalStyle } from '../../../helpers'
import { CopyToClipboard, Icon } from '../../atoms'
import { StatusTag } from '../../atoms/StatusTag'
import type { StatusTone } from '../../atoms/StatusTag'
import { AwesomeModal } from '../AwesomeModal'
import { getDateFormatter, useDateFormatter } from '../../../hooks/useDateFormatter'
import { authorizedDetail, deniedMessage, isEmail, isReleasable, matchesEntry, sinceLabel, tagOf, titleOf, units, validDate } from './helpers'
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
  const available = data.available
  const items: Array<{ label: string, value?: number, tone: StatusTone, hint: string }> = [
    { label: 'Disponibles', value: available, tone: available == null || available === 0 ? 'review' : available < 0 ? 'failed' : 'success', hint: 'Unidades libres para vender' },
    { label: 'Existencias', value: data.onHand, tone: 'submitted', hint: 'Stock físico registrado' },
    { label: 'Reservadas', value: data.reserved, tone: data.reserved == null ? 'review' : data.reserved === 0 ? 'success' : 'pending', hint: 'Unidades que esperan mesas y pedidos' },
    // Solo cuando las hay: explican por qué lo disponible es menos que existencias − reservadas.
    ...((data.held ?? 0) > 0 ? [{ label: 'Apartadas', value: data.held, tone: 'review' as const, hint: 'Apartadas por daño o vencimiento' }] : [])
  ]
  return (
    <dl className={styles.stats} aria-label='Existencias del producto'>
      {items.map(item => (
        <div className={styles.stat} data-tone={item.tone} key={item.label}>
          <dt><StatusTag tone={item.tone} label={item.label} size='sm' title={item.hint} className={styles.stock_tag} /></dt>
          <dd title={item.value == null ? 'Dato no disponible' : String(item.value)}>{item.value == null ? '—' : numberFormat.format(item.value)}</dd>
        </div>
      ))}
    </dl>
  )
}

interface CopyProps { text: string, label: string, copiedMessage: string }
const CopyAction = ({ text, label, copiedMessage }: CopyProps) => (
  <span className={styles.copy_slot}><CopyToClipboard compact showText={false} text={text} label={label} copiedMessage={copiedMessage} /></span>
)

const EntryCard = ({ entry, at, tableHref, onOpenPending, onHide }: {
  entry: CommitmentLocation, at: number, tableHref?: CommitmentsLocatorProps['tableHref'], onOpenPending?: CommitmentsLocatorProps['onOpenPending'], onHide: () => void
}) => {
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
      <div className={styles.entry_header}>
        <span className={styles.entry_icon} aria-hidden='true'><Icon color='currentColor' icon={entry.anomaly != null ? 'IconWarning' : detail == null ? 'IconLock' : entry.source === 'TABLE' ? 'IconStore' : 'IconInvoice'} size={19} /></span>
        <div className={styles.identity}>
          <div className={styles.title_row}>
            <strong className={styles.entry_title} title={title}>{title}</strong>
            {ticket && entry.source === 'WAITLIST' && entry.anomaly == null && <CopyAction text={ticket} label='Copiar identificador del pedido' copiedMessage='Identificador copiado' />}
          </div>
          <span className={styles.entry_kind}>{entry.source === 'TABLE' ? 'Mesa' : 'Pedido pendiente'}</span>
        </div>
        <div className={styles.entry_status}><StatusTag tone={status.tone} label={status.label} size='sm' /></div>
      </div>
      <div className={styles.entry_meta}>
        <span className={styles.quantity}><Icon color='currentColor' icon='IconBoxes' size={15} /><strong>{units(entry.outstanding)}</strong></span>
        {since && <span className={styles.age}><Icon color='currentColor' icon='time' size={15} /><time dateTime={since.toISOString()} title={getDateFormatter().formatDateTime(since)}>{sinceLabel(entry.since, at)}</time></span>}
      </div>
      {detail == null
        ? <p className={styles.denied} role='note'>{deniedMessage(entry)}</p>
        : (
        <>
          {entry.anomaly != null && <p className={styles.denied} role='note'>{deniedMessage(entry)}</p>}
          {(assigned || detail.customerName) && (
            <dl className={styles.people}>
              {assigned && <div className={styles.person}><dt><Icon color='currentColor' icon='IconUser' size={16} /> Responsable</dt><dd><span className={styles.value_text} title={assignedName}>{assignedName}</span>{isEmail(assignedName) && <CopyAction text={assignedName} label={`Copiar correo de ${assignedName}`} copiedMessage='Correo copiado' />}</dd></div>}
              {detail.customerName && <div className={styles.person}><dt><Icon color='currentColor' icon='IconUser' size={16} /> Cliente</dt><dd><span className={styles.value_text} title={detail.customerName}>{detail.customerName}</span></dd></div>}
            </dl>
          )}
          {(hasDetails || canOpenTable || canOpenOrder) && <div className={styles.card_actions}>
            {hasDetails && <details className={styles.details}>
              <summary><Icon color='currentColor' icon='IconArrowBottom' size={14} /> Detalles</summary>
              <div className={styles.details_inner}>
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
              </div>
            </details>}
            {canOpenTable && <Link className={styles.primary_action} href={tableHref(tableId)} target='_blank' rel='noopener noreferrer' onClick={onHide}>Ir a la mesa <Icon color='currentColor' icon='IconArrowUpRight' size={14} /></Link>}
            {canOpenOrder && <button className={styles.primary_action} type='button' onClick={() => onOpenPending(detail.sessionId)}>Abrir pedido <Icon color='currentColor' icon='IconArrowUpRight' size={14} /></button>}
          </div>}
        </>
          )}
    </li>
  )
}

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
  const searchId = useId()
  const filterId = useId()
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

  return <section className={styles.locator} aria-label={productName ? `Reservas de ${productName}` : 'Detalle de unidades en pedidos'}>
    <div className={styles.overview}>
      <div className={styles.product}><span className={styles.product_icon} aria-hidden='true'><Icon color='currentColor' icon='IconBoxes' size={22} /></span><div><p className={styles.eyebrow}>Inventario / Compromisos</p><h2 className={styles.product_name} title={productName}>{productName || 'Producto'}</h2></div></div>
      {showInventory && locator && <Inventory data={locator} />}
      {firstLoad && <div className={styles.stat_skeleton} aria-hidden='true'><span /><span /><span /></div>}
      {locator?.inconsistent === true && <p className={styles.warning} role='alert'><Icon color='currentColor' icon='IconWarning' size={17} /> Hay más unidades apartadas que existencias. Revisa el inventario o las reservas marcadas como inconsistentes.</p>}
    </div>
    <div className={styles.body} aria-busy={loading}>
      {locator != null && <div className={styles.list_header}>
        <div><h3>Detalle de reservas</h3><p className={styles.summary}><b>{units(total)}</b> {total === 1 ? 'apartada' : 'apartadas'} · {entries.length} {entries.length === 1 ? 'origen' : 'orígenes'}{denied > 0 && <> · {units(denied)} sin acceso</>}</p></div>
        {fullAccess && entries.length > 0 && <span className={styles.scope} title='Tienes acceso a todos los pedidos de la tienda'><Icon color='currentColor' icon='IconLock' size={14} /> Acceso completo</span>}
      </div>}
      {error != null && <div className={styles.error} role='alert'><Icon color='currentColor' icon='IconWarning' size={19} /><div><strong>{locator == null ? 'No se pudieron consultar las reservas' : 'No se pudo actualizar'}</strong><p>{error}{locator != null ? ' · Mostrando los últimos datos recibidos.' : ''}</p></div>{locator == null && onRetry && <button className={styles.secondary_action} type='button' disabled={loading} onClick={onRetry}>Reintentar</button>}</div>}
      {firstLoad && <div className={styles.skeleton} role='status'><span className={styles.sr_only}>Consultando reservas…</span><div /><div /><div /></div>}
      {!firstLoad && error == null && locator == null && <p className={styles.empty} role='status'>Todavía no hay datos de reservas.</p>}
      {locator != null && error == null && entries.length === 0 && <p className={styles.empty} role='status'>Ya no hay unidades de este producto en pedidos.</p>}
      {showFilters && <div className={styles.filters}><div className={styles.search}><label className={styles.sr_only} htmlFor={searchId}>Buscar pedido</label><input id={searchId} type='search' value={query} onChange={event => setQuery(event.target.value)} placeholder='Buscar pedido o mesa' /></div><div><label className={styles.sr_only} htmlFor={filterId}>Estado</label><select id={filterId} value={status} onChange={event => setStatus(event.target.value)}><option value=''>Todos los estados</option>{FILTERS.filter(option => status === option || entries.some(entry => tagOf(entry).label === option)).map(option => <option key={option} value={option}>{option}</option>)}</select></div></div>}
      {entries.length > 0 && filtered.length === 0 && <div className={styles.empty}><p role='status'>Ningún pedido coincide con la búsqueda y el estado.</p><button className={styles.secondary_action} type='button' onClick={() => { setQuery(''); setStatus('') }}>Limpiar filtros</button></div>}
      {grouped.map(group => <div className={styles.group} key={group.title}>{entries.length > 1 && <h4>{group.title}<span>{group.entries.length}</span></h4>}<ul className={styles.list} aria-label={group.title}>{group.entries.map(entry => <EntryCard key={entry.key} entry={entry} at={at} tableHref={tableHref} onOpenPending={onOpenPending} onHide={onHide} />)}</ul></div>)}
      {canRelease && onReleaseAnomalies && <AnomalyRelease key={`${openVersion}:${releaseKey}`} onRelease={onReleaseAnomalies} />}
    </div>
    {locator != null && <footer className={styles.footer}><div className={styles.connection}><span className={styles.live} data-state={liveState} aria-live='polite'>{liveLabel}</span>{validDate(lastUpdatedAt) && <span className={styles.timestamp}>Última lectura: <DateValue value={lastUpdatedAt} /></span>}</div>{onRetry && <button className={styles.secondary_action} type='button' onClick={onRetry} disabled={loading}><span className={loading ? styles.spinning : styles.refresh_icon}><Icon color='currentColor' icon='IconReload' size={16} /></span> Actualizar</button>}</footer>}
  </section>
}

/**
 * Apertura animada de los detalles. Se inyecta en tiempo de ejecución porque Lightning CSS (Turbopack,
 * Next 15.2) rechaza `::details-content` al compilar el módulo CSS; el navegador sí lo entiende y,
 * sin soporte de interpolate-size, @supports lo ignora.
 */
const DETAILS_MOTION_CSS = `@supports (interpolate-size: allow-keywords) {
  .${styles.details}::details-content { block-size: 0; overflow: clip; interpolate-size: allow-keywords; transition: block-size 240ms cubic-bezier(.2, 0, 0, 1), content-visibility 240ms allow-discrete; }
  .${styles.details}[open]::details-content { block-size: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .${styles.details}::details-content { transition: none !important; }
}`

export const CommitmentsLocator: React.FC<CommitmentsLocatorProps> = props => (
  <AwesomeModal title='Unidades en pedidos' customHeight='auto' show={props.show} size={styles.modal_size} header footer={false} borderRadius={getGlobalStyle('--border-radius-md')} onHide={props.onHide} zIndex={getGlobalStyle('--z-index-high')}>
    <style>{DETAILS_MOTION_CSS}</style>
    <LocatorContent key={props.productName ?? ''} {...props} />
  </AwesomeModal>
)
