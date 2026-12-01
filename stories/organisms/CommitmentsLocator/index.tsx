import React, { useEffect, useState } from 'react'
import Link from 'next/link'

import { getGlobalStyle } from '../../../helpers'
import { Button, StatusTag } from '../../atoms'
import { MODAL_SIZES } from '../../molecules/Modal/helpers'
import { AwesomeModal } from '../AwesomeModal'
import { ANOMALY_LABEL, deniedMessage, handlersLabel, sinceLabel, tagOf, titleOf, units } from './helpers'
import styles from './styles.module.css'
import type { CommitmentLocation, CommitmentsLocatorProps } from './types'

export type { CommitmentLocation, CommitmentLocatorData, CommitmentsLocatorProps } from './types'

const reasonNote: Partial<Record<CommitmentLocation['reason'], string>> = {
  CREATOR: 'Lo mandaste a pendiente; ahora lo tiene tomado otra persona.'
}

type ReleaseStep =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'preview', released: number, message: string }
  | { kind: 'done', ok: boolean, message: string }

/**
 * "Revisar y liberar": preview first (server re-derives anomalies with the unit locked), then confirm.
 * @param root0 - Props.
 * @param root0.onRelease - Release callback (dryRun flag).
 * @returns Admin block.
 */
const AnomalyRelease: React.FC<{ onRelease: NonNullable<CommitmentsLocatorProps['onReleaseAnomalies']> }> = ({ onRelease }) => {
  const [step, setStep] = useState<ReleaseStep>({ kind: 'idle' })
  const run = async (dryRun: boolean): Promise<void> => {
    setStep({ kind: 'busy' })
    const result = await onRelease(dryRun)
    if (dryRun && result.success && result.released > 0) setStep({ kind: 'preview', released: result.released, message: result.message })
    else setStep({ kind: 'done', ok: result.success, message: result.message })
  }

  return (
    <div className={styles.release} aria-live='polite'>
      {(step.kind === 'idle' || step.kind === 'busy') && (
        <button className={styles.action} type='button' disabled={step.kind === 'busy'} onClick={() => { void run(true) }}>
          {step.kind === 'busy' ? 'Revisando…' : 'Revisar y liberar reservas anómalas'}
        </button>
      )}
      {step.kind === 'preview' && (
        <>
          <p>{step.message} Las mesas y pedidos activos no se tocan. Queda registrado en el historial de inventario.</p>
          <button className={styles.action} type='button' onClick={() => { void run(false) }}>Liberar {units(step.released)}</button>
          <button className={styles.refresh} type='button' onClick={() => setStep({ kind: 'idle' })}>Cancelar</button>
        </>
      )}
      {step.kind === 'done' && <p role={step.ok ? 'status' : 'alert'}>{step.message}</p>}
    </div>
  )
}

/**
 * "¿Dónde están las unidades en pedidos?": mesas abiertas y lista de espera que comprometen
 * el producto. El acceso lo decide el servidor (quien maneja la mesa/pendiente, o alcance completo);
 * aquí solo se pinta: una fila denegada nunca trae detalle.
 * @param root0 - Props.
 * @returns Modal.
 */
export const CommitmentsLocator: React.FC<CommitmentsLocatorProps> = ({
  show,
  onHide,
  productName,
  locator,
  loading = false,
  error = null,
  onRetry,
  tableHref,
  onOpenPending,
  now,
  onReleaseAnomalies
}) => {
  // "hace X min" avanza mientras el modal está abierto.
  const [clock, setClock] = useState(() => now ?? Date.now())
  useEffect(() => {
    if (!show || now != null) return undefined
    setClock(Date.now())
    const timer = setInterval(() => { setClock(Date.now()) }, 30_000)
    return () => { clearInterval(timer) }
  }, [show, now])
  const at = now ?? clock

  const entries = locator?.entries ?? []
  const firstLoad = loading && locator == null
  const total = locator?.totalOutstanding ?? 0
  const denied = locator?.deniedOutstanding ?? 0

  const renderEntry = (entry: CommitmentLocation): React.ReactNode => {
    const tag = tagOf(entry)
    const allowed = entry.access === 'ALLOWED' && entry.detail != null
    const handlers = allowed ? handlersLabel(entry) : null
    const customer = entry.detail?.customerName
    const reference = entry.detail?.reference
    const tableId = entry.detail?.tableId
    return (
      <li className={`${styles.entry} ${allowed ? '' : styles.entry_denied}`} key={entry.key} data-access={entry.access}>
        <div className={styles.entry_head}>
          <span className={styles.entry_icon} aria-hidden='true'>
            <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
              {!allowed
                ? <><path d='M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2z' /><path d='M8 11v-4a4 4 0 1 1 8 0v4' /></>
                : entry.source === 'TABLE'
                  ? <><path d='M3 8h18' /><path d='M6 8v12' /><path d='M18 8v12' /><path d='M5 4h14' /></>
                  : <><path d='M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0' /><path d='M12 7v5l3 3' /></>}
            </svg>
          </span>
          <div className={styles.entry_main}>
            <strong className={styles.entry_title}>
              {entry.anomaly != null
                ? ANOMALY_LABEL[entry.anomaly]
                : allowed ? titleOf(entry) : entry.source === 'TABLE' ? 'Una mesa' : 'Un pedido pendiente'}
            </strong>
            <span className={styles.entry_meta}>
              {units(entry.outstanding)} · {sinceLabel(entry.since, at)}
            </span>
          </div>
          <StatusTag label={tag.label} size='sm' tone={tag.tone} />
        </div>

        {allowed
          ? (
            <div className={styles.entry_body}>
              {customer != null && customer !== '' && <span>Cliente: <b>{customer}</b></span>}
              {reference != null && reference !== '' && <span>Referencia: {reference}</span>}
              {handlers != null && <span>Atiende: <b>{handlers}</b></span>}
              {reasonNote[entry.reason] != null && <span className={styles.note}>{reasonNote[entry.reason]}</span>}
              <div className={styles.entry_actions}>
                {entry.source === 'TABLE' && tableId != null && tableHref != null && (
                  <Link
                    className={styles.action}
                    href={tableHref(tableId)}
                    target='_blank'
                    rel='noopener noreferrer'
                    title='Abre la mesa en otra pestaña para no perder la venta en curso'
                    onClick={onHide}
                  >
                    Ir a la mesa
                  </Link>
                )}
                {entry.source === 'WAITLIST' && onOpenPending != null && (
                  <button className={styles.action} type='button' onClick={onOpenPending}>Abrir pendientes</button>
                )}
              </div>
            </div>
            )
          : <p className={styles.denied} role='note'>{deniedMessage(entry)}</p>}
      </li>
    )
  }

  return (
    <AwesomeModal
      title={productName != null && productName !== '' ? `Unidades en pedidos · ${productName}` : 'Unidades en pedidos'}
      show={show}
      size={MODAL_SIZES.small}
      header
      footer={false}
      borderRadius={getGlobalStyle('--border-radius-xs')}
      onHide={onHide}
      zIndex={getGlobalStyle('--z-index-high')}
    >
      <section className={styles.locator} aria-busy={loading} aria-label='Dónde están las unidades en pedidos'>
        {locator != null && total > 0 && (
          <p className={styles.summary} aria-live='polite'>
            <b>{units(total)}</b> {total === 1 ? 'apartada' : 'apartadas'} en {entries.length} {entries.length === 1 ? 'pedido' : 'pedidos'}
            {denied > 0 && <> · {units(denied)} sin acceso</>}
          </p>
        )}
        {locator?.onHand != null && locator.managed !== false && (
          <dl className={styles.stats} aria-label='Existencias del producto'>
            <div><dt>Existencias</dt><dd>{locator.onHand}</dd></div>
            <div><dt>Disponibles</dt><dd className={(locator.available ?? 0) < 0 ? styles.stat_negative : undefined}>{locator.available}</dd></div>
            <div><dt>Reservadas</dt><dd>{locator.reserved}</dd></div>
          </dl>
        )}
        {locator?.inconsistent === true && (
          <p className={styles.warning} role='alert'>
            Hay más unidades apartadas que existencias. Revisa el inventario o las reservas marcadas como inconsistentes.
          </p>
        )}
        {(locator?.viewerHasFullAccess ?? locator?.viewerIsSuperAdmin) === true && entries.length > 0 && (
          <p className={styles.admin}>Tienes acceso a todos los pedidos de la tienda.</p>
        )}
        {onReleaseAnomalies != null && locator?.viewerHasFullAccess === true && entries.some(entry => entry.anomaly != null && entry.anomaly !== 'UNKNOWN_OWNER') && (
          <AnomalyRelease key={productName ?? ''} onRelease={onReleaseAnomalies} />
        )}

        {firstLoad && (
          <ul className={styles.list} aria-hidden='true'>
            {[0, 1].map(index => <li className={styles.skeleton} key={index} />)}
          </ul>
        )}

        {!firstLoad && error != null && (
          <div className={styles.state} role='alert'>
            <p>{error}</p>
            {onRetry != null && <Button onClick={onRetry}>Reintentar</Button>}
          </div>
        )}

        {!firstLoad && error == null && locator != null && entries.length === 0 && (
          <div className={styles.state} role='status'>
            <p>Ya no hay unidades de este producto en pedidos.</p>
          </div>
        )}

        {entries.length > 0 && <ul className={styles.list}>{entries.map(renderEntry)}</ul>}

        {locator != null && (
          <footer className={styles.footer}>
            <span className={styles.live}>{loading ? 'Actualizando…' : 'Se actualiza en tiempo real'}</span>
            {onRetry != null && (
              <button className={styles.refresh} type='button' onClick={onRetry} disabled={loading}>Actualizar</button>
            )}
          </footer>
        )}
      </section>
    </AwesomeModal>
  )
}
