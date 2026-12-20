'use client'

import React from 'react'

import { useDateFormatter } from '../../../hooks/useDateFormatter'
import { Icon } from '../../atoms/Icon'
import { StatusTag, type StatusTone } from '../../atoms/StatusTag'
// The timeline shares its visual language with the financial history.
import styles from '../FinancialHistoryCard/styles.module.css'
import local from './styles.module.css'

export type StatusActorEmployment = 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | 'INVITED'

/** Current relationship of whoever moved the order with the store. */
export interface StatusChangeActor {
  isOwner: boolean
  employment?: StatusActorEmployment | null
  /** Present only when the reader may open the employee profile. */
  employeeId?: string | null
}

export interface StatusChangeEntry {
  id: string
  fromStatusName?: string | null
  toStatusName?: string | null
  /** Colors configured for each status type (text and background). */
  fromStatusColor?: string | null
  fromStatusBackgroundColor?: string | null
  toStatusColor?: string | null
  toStatusBackgroundColor?: string | null
  movedBy: string
  movedByName?: string | null
  actor?: StatusChangeActor | null
  createdAt: string
}

export interface StatusHistoryCardProps {
  /** Status changes, newest first. */
  items: readonly StatusChangeEntry[]
  loading?: boolean
  loadingMore?: boolean
  error?: string | null
  totalRecords?: number
  hasMore?: boolean
  onRetry?: () => void
  onLoadMore?: () => void
  /** Opens the employee profile; the link is hidden when omitted or when the id is not available. */
  onViewEmployee?: (employeeId: string) => void
  id?: string
  title?: string
  /** Header toggles the timeline (disclosure). Default false keeps the card always open. */
  collapsible?: boolean
  /** Initial state when `collapsible`. Default false (collapsed). */
  defaultOpen?: boolean
}

const EMPLOYMENT_TAGS: Record<StatusActorEmployment, { label: string, tone: StatusTone }> = {
  ACTIVE: { label: 'Empleado', tone: 'success' },
  SUSPENDED: { label: 'Empleado suspendido', tone: 'review' },
  REVOKED: { label: 'Dado de baja', tone: 'expired' },
  INVITED: { label: 'Invitación pendiente', tone: 'pending' }
}

/** Role tags of an actor; an owner who is also an employee gets both. */
function actorTags (actor: StatusChangeActor | null | undefined): Array<{ label: string, tone: StatusTone, title?: string }> {
  if (actor == null) return [{ label: 'Rol no disponible', tone: 'expired' }]
  const tags: Array<{ label: string, tone: StatusTone, title?: string }> = []
  if (actor.isOwner) tags.push({ label: 'Superadmin', tone: 'submitted' })
  if (actor.employment != null) tags.push({ ...EMPLOYMENT_TAGS[actor.employment], title: 'Relación actual con el comercio' })
  if (tags.length === 0) tags.push({ label: 'Rol no disponible', tone: 'expired' })
  return tags
}

/** Status-change timeline of one order: from → to, when and who moved it. */
export const StatusHistoryCard: React.FC<StatusHistoryCardProps> = ({
  items, loading = false, loadingMore = false, error = null, totalRecords, hasMore = false,
  onRetry, onLoadMore, onViewEmployee, id, title = 'Cambios de estado', collapsible = false, defaultOpen = false
}) => {
  const bodyId = React.useId()
  const [open, setOpen] = React.useState(!collapsible || defaultOpen)
  const expanded = !collapsible || open
  const { formatDateTime } = useDateFormatter()
  const titleId = `${id ?? 'status-history'}-title`
  const empty = items.length === 0
  const count = totalRecords ?? items.length
  const failed = error != null && error !== ''
  // Abierta, el detalle ya anuncia conteo y error: el resumen de cabecera no se lee dos veces.
  const summaryHidden = collapsible ? open : undefined

  const headerContent = (
    <>
      <span className={styles.badge} aria-hidden='true'><Icon icon='IconStatusChange' size={16} color='currentColor' /></span>
      {collapsible ? <span id={titleId} className={styles.title}>{title}</span> : <h2 id={titleId} className={styles.title}>{title}</h2>}
      {!loading && !empty && <span className={styles.count} aria-hidden={summaryHidden}>{`${count} ${count === 1 ? 'cambio' : 'cambios'}`}</span>}
      {/* Plegada, la cabecera es lo único visible: un fallo de carga (inicial o de recarga) no puede leerse como «Sin cambios» ni quedar oculto tras el conteo. */}
      {collapsible && !loading && failed && <span className={`${styles.count} ${local.countError}`} aria-hidden={open}>{empty ? 'Error al cargar' : '· Error al cargar'}</span>}
      {collapsible && !loading && empty && !failed && <span className={styles.count} aria-hidden={open}>Sin cambios</span>}
    </>
  )
  const content = (
    <>
      {failed && (
        <div className={local.error} role='alert'>
          <span>{error}</span>
          {onRetry !== undefined && <button type='button' className={local.link} onClick={onRetry}>Reintentar</button>}
        </div>
      )}
      {loading && empty && <p className={styles.state} role='status'>Consultando cambios…</p>}
      {!loading && empty && !failed && <p className={styles.state}>Esta orden aún no ha cambiado de estado.</p>}
      {!empty && (
        <ol className={styles.timeline} aria-label='Cambios de estado, del más reciente al más antiguo'>
          {items.map(item => {
            const actorName = item.movedByName?.trim() ?? ''
            const name = actorName !== '' ? actorName : `Usuario ${item.movedBy.slice(0, 8)}`
            const profileId = item.actor?.employeeId
            const disabled = item.actor?.employment === 'SUSPENDED' || item.actor?.employment === 'REVOKED'
            return (
              <li key={item.id} className={styles.event} data-tone='neutral'>
                <span className={styles.marker} aria-hidden='true'><Icon icon='IconArrowRight' size={14} color='currentColor' /></span>
                <div className={styles.body}>
                  <div className={styles.line}>
                    <strong className={styles.event_title}>
                      <span className={local.transition}>
                        <StatusTag label={item.fromStatusName ?? 'Estado anterior no disponible'} tone='expired' size='sm' hideIcon={false}
                          color={item.fromStatusColor} backgroundColor={item.fromStatusBackgroundColor} />
                        <span className={local.arrow} aria-hidden='true'><Icon icon='IconArrowRight' size={14} color='currentColor' /></span>
                        <span className={local.sr}> a </span>
                        <StatusTag label={item.toStatusName ?? 'Estado no disponible'} tone='progress' size='sm'
                          color={item.toStatusColor} backgroundColor={item.toStatusBackgroundColor} />
                      </span>
                    </strong>
                  </div>
                  <p className={styles.meta}>
                    <time dateTime={item.createdAt}>{formatDateTime(item.createdAt, { fallback: '—' })}</time>
                  </p>
                  <div className={local.actor} data-disabled={disabled}>
                    <Icon icon='IconUser' size={14} color='currentColor' />
                    {profileId != null && profileId !== '' && onViewEmployee !== undefined
                      ? <button type='button' className={local.profile} aria-label={`Ver perfil de ${name}`} onClick={() => onViewEmployee(profileId)}>{name}</button>
                      : <span className={local.name}>{name}</span>}
                    {actorTags(item.actor).map(tag => <StatusTag key={tag.label} label={tag.label} tone={tag.tone} title={tag.title} size='sm' />)}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
      {hasMore && onLoadMore !== undefined && (
        <button type='button' className={local.more} disabled={loadingMore} onClick={onLoadMore}>
          {loadingMore ? 'Cargando…' : 'Mostrar más cambios'}
        </button>
      )}
    </>
  )

  return (
    <section
      id={id}
      className={styles.card}
      aria-labelledby={titleId}
      aria-busy={loading}
      data-empty={empty && !loading}
      data-collapsible={collapsible}
      data-open={expanded}
    >
      {collapsible
        ? (
          <h2 className={styles.heading}>
            <button
              type='button'
              className={styles.header}
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => { setOpen(current => !current) }}
            >
              {headerContent}
              <span className={styles.chevron} data-open={open} aria-hidden='true'><Icon icon='IconArrowBottom' size={12} color='currentColor' /></span>
            </button>
          </h2>
          )
        : <header className={styles.header}>{headerContent}</header>}
      {collapsible
        ? (
          <div id={bodyId} className={styles.collapse} data-open={open} inert={!open} aria-hidden={!open}>
            <div className={styles.collapseInner}>
              <div className={styles.collapseBody}>{content}</div>
            </div>
          </div>
          )
        : content}
    </section>
  )
}
