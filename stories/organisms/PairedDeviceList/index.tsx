'use client'

import React, { useEffect, useId, useState } from 'react'
import { AwesomeModal } from '../AwesomeModal'
import { Button } from '../../atoms/Button'
import { Icon } from '../../atoms/Icon'
import { StatusTag } from '../../atoms/StatusTag'
import { Options } from '../../molecules/Acordion'
import { ContextualEmptyState } from '../../molecules/ContextualEmptyState'
import { InputHooks } from '../../molecules/Inputs/InputHooks/InputHooks'
import { Skeleton } from '../../molecules/Skeleton'
import { useDateFormatter } from '../../../hooks/useDateFormatter'
import { deviceKindIcons } from '../Devices/PlatformIcons'
import styles from './styles.module.css'

/** Account with an open session on the device (not proof that it is online now). */
export interface PairedDeviceUserView {
  userId: string
  name?: string | null
  email?: string | null
  /** Temporary employee access (QR) instead of an account session. */
  temporary?: boolean
  lastActiveAt?: string | null
}

export interface PairedDeviceView {
  id: string
  name: string
  /** Readable browser and system as the server reports it ("Chrome en Android"). */
  userAgent?: string | null
  lastIp?: string | null
  /** Last request the server received from the device (a confirmed connection). */
  lastSeenAt?: string | null
  createdAt: string
  revokedAt?: string | null
  /** The device showing this list. */
  current?: boolean
  /** The main computer (runs the local server): always allowed, never paired, renamed or revoked. */
  main?: boolean
  /** Open sessions. Undefined: not reported; empty: nobody. */
  activeUsers?: PairedDeviceUserView[]
}

/** A failed row action: shown in that row (or its dialog) so it can be retried. */
export interface PairedDeviceActionError {
  id: string
  action: 'rename' | 'revoke'
  message: string
}

export interface PairedDeviceListProps {
  devices: PairedDeviceView[]
  loading?: boolean
  /** The list could not be read: shown as an error, never as "no devices". */
  error?: boolean
  onRetry?: () => void
  emptyTitle?: string
  emptyDescription?: string
  /** Accessible name of the list. */
  ariaLabel?: string
  /** Without permission to manage: no rename/revoke actions. */
  canManage?: boolean
  /** Device whose action is in flight. */
  busyId?: string | null
  actionError?: PairedDeviceActionError | null
  /** Extra sentence of the revoke confirmation (e.g. what the store requirement implies). */
  revokeNote?: string
  /** Resolve `false` when the action failed: the form / dialog stays open to retry. */
  onRename?: (id: string, name: string) => boolean | undefined | Promise<boolean | undefined>
  onRevoke?: (id: string) => boolean | undefined | Promise<boolean | undefined>
}

export const DEVICE_NAME_MIN = 2
export const DEVICE_NAME_MAX = 60

export type PlatformKind = 'Desktop' | 'Mobile' | 'Tablet' | 'Generic'

/**
 * Device type only from sufficient signals: "iPhone" / "iPad" name the hardware, desktop systems
 * imply a computer. "Android" or "iOS" alone may be a phone or a tablet: generic.
 */
export const platformKind = (agent?: string | null): PlatformKind => {
  const text = agent ?? ''
  if (/\biPad\b/i.test(text)) return 'Tablet'
  if (/\biPhone\b/i.test(text)) return 'Mobile'
  if (/\b(Windows|macOS|Mac OS|Linux|Chrome ?OS|Ubuntu)\b/i.test(text)) return 'Desktop'
  return 'Generic'
}

const KIND_ICON: Record<PlatformKind, React.ReactNode> = {
  Desktop: deviceKindIcons.Desktop,
  Mobile: deviceKindIcons.Mobile,
  Tablet: deviceKindIcons.Tablet,
  Generic: deviceKindIcons.Browser
}

/** Non-empty text, or null. */
const filled = (value?: string | null): string | null => (typeof value === 'string' && value.trim() !== '' ? value : null)

const personName = (user: PairedDeviceUserView): string => filled(user.name) ?? filled(user.email) ?? 'Usuario'

interface RowProps {
  device: PairedDeviceView
  canManage: boolean
  busy: boolean
  actionError: PairedDeviceActionError | null
  revokeNote?: string
  onRename?: PairedDeviceListProps['onRename']
  onRevoke?: PairedDeviceListProps['onRevoke']
}

const DeviceRow = React.memo(function DeviceRow ({ device, canManage, busy, actionError, revokeNote, onRename, onRevoke }: RowProps) {
  const { formatDateTime, formatRelative } = useDateFormatter()
  const nameId = useId()
  const [expanded, setExpanded] = useState(false)
  const [mode, setMode] = useState<'view' | 'rename' | 'confirm'>('view')
  const [name, setName] = useState(device.name)
  const main = device.main === true
  const revoked = !main && filled(device.revokedAt) !== null
  const kind: PlatformKind = main ? 'Desktop' : platformKind(device.userAgent)
  const users = device.activeUsers ?? []
  const trimmed = name.trim()
  const validName = trimmed.length >= DEVICE_NAME_MIN && trimmed.length <= DEVICE_NAME_MAX
  const renameError = actionError?.action === 'rename' ? actionError.message : null
  const revokeError = actionError?.action === 'revoke' ? actionError.message : null
  const lastActivity = main ? users[0]?.lastActiveAt ?? null : device.lastSeenAt ?? null

  // A renamed device brings its new name: the field follows it while not editing.
  useEffect(() => { if (mode !== 'rename') setName(device.name) }, [device.name, mode])
  // Once revoked the confirmation has nothing left to do.
  useEffect(() => { if (revoked && mode === 'confirm') setMode('view') }, [revoked, mode])

  const exact = (value?: string | null): string => filled(value) !== null ? formatDateTime(String(value), { fallback: String(value) }) : ''
  const when = (value?: string | null): React.ReactNode => {
    if (filled(value) === null) return null
    const relative = formatRelative(String(value), { fallback: '' })
    return <time dateTime={String(value)} title={exact(value)}>{relative !== '' ? relative : exact(value)}</time>
  }
  const exactWithRelative = (value?: string | null): React.ReactNode => {
    if (filled(value) === null) return '—'
    const relative = formatRelative(String(value), { fallback: '' })
    return <time dateTime={String(value)}>{exact(value)}{relative !== '' ? ` (${relative})` : ''}</time>
  }

  const save = async (): Promise<void> => {
    if (busy) return
    if (!validName) return
    if (trimmed === device.name) { setMode('view'); return }
    const result = await onRename?.(device.id, trimmed)
    if (result !== false) setMode('view')
  }

  const confirmRevoke = async (): Promise<void> => {
    if (busy) return
    const result = await onRevoke?.(device.id)
    if (result !== false) setMode('view')
  }

  const sessionSummary = users.length === 0
    ? (main ? 'Sin ingresos registrados' : 'Sin sesión abierta')
    : `${main ? 'Último ingreso' : 'Sesión de'} ${personName(users[0])}${users.length > 1 ? ` y ${users.length - 1} más` : ''}`

  return (
    <li aria-current={device.current === true ? 'true' : undefined} className={styles.row} data-main={main || undefined} data-revoked={revoked || undefined}>
      <div className={styles.summary}>
        <span aria-hidden='true' className={styles.kind}>{KIND_ICON[kind]}</span>
        <div className={styles.text}>
          <div className={styles.heading}>
            <h3 className={styles.name} id={nameId}>{device.name}</h3>
            {main
              ? <span className={styles.permanent}><Icon color='currentColor' icon='IconLock' size={12} />Acceso permanente</span>
              : <StatusTag label={revoked ? 'Revocado' : 'Vinculado'} size='sm' tone={revoked ? 'expired' : 'success'} />}
            {device.current === true && <StatusTag label='Este dispositivo' size='sm' tone='submitted' />}
          </div>
          <p className={styles.meta}>
            <span>{main ? 'Ejecuta el servidor local' : filled(device.userAgent) ?? 'Navegador sin identificar'}</span>
            {!revoked && device.activeUsers !== undefined && <span>{sessionSummary}</span>}
          </p>
          <p className={styles.meta}>
            {revoked
              ? <span>Revocado {when(device.revokedAt)}</span>
              : lastActivity !== null
                ? <span>{main ? 'Última actividad' : 'Última conexión confirmada'} {when(lastActivity)}</span>
                : <span>{main ? 'Sin actividad registrada' : 'Aún no se ha conectado tras vincularse'}</span>}
          </p>
        </div>
      </div>

      <Options
        active={expanded}
        className={styles.disclosure}
        density='compact'
        handleClick={() => { setExpanded(value => !value) }}
        label={<>{expanded ? 'Ocultar detalles' : 'Ver detalles'}<span className={styles.sr_only}> de {device.name}</span></>}
        variant='ghost'
      >
      <div className={styles.panel}>
        <div className={styles.groups}>
          <section aria-label='Dispositivo' className={styles.group}>
            <h4>Dispositivo</h4>
            <dl>
              <div><dt>Plataforma</dt><dd>{main ? 'Equipo donde corre el servidor local' : filled(device.userAgent) ?? 'Sin identificar'}</dd></div>
              <div><dt>Acceso</dt><dd>{main ? 'Siempre permitido, no necesita vinculación' : revoked ? 'Vinculación revocada' : 'Vinculación válida'}</dd></div>
            </dl>
          </section>

          <section aria-label='Conexión' className={styles.group}>
            <h4>Conexión</h4>
            <dl>
              {!main && <div><dt>Última IP</dt><dd className={styles.mono}>{filled(device.lastIp) ?? '—'}</dd></div>}
              <div><dt>{main ? 'Última actividad' : 'Última conexión confirmada'}</dt><dd>{exactWithRelative(lastActivity)}</dd></div>
            </dl>
          </section>

          {!revoked && device.activeUsers !== undefined && (
            <section aria-label={`Sesiones en ${device.name}`} className={styles.group}>
              <h4>{main ? 'Últimos ingresos' : 'Sesiones abiertas'}</h4>
              {users.length === 0
                ? <p className={styles.empty_text}>{main ? 'Sin ingresos registrados.' : 'Nadie tiene una sesión abierta en este dispositivo.'}</p>
                : (
                  <ul className={styles.people}>
                    {users.map(user => (
                      <li className={styles.person} key={`${user.userId}-${user.temporary === true ? 't' : 's'}`}>
                        <span className={styles.person_name}>{personName(user)}</span>
                        {filled(user.name) !== null && filled(user.email) !== null && user.name !== user.email && <span className={styles.person_meta}>{user.email}</span>}
                        <span className={styles.person_meta}>
                          {user.temporary === true ? 'Acceso temporal' : 'Sesión de cuenta'}
                          {filled(user.lastActiveAt) !== null && <> · actividad {when(user.lastActiveAt)}</>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  )}
            </section>
          )}

          {!main && (
            <section aria-label='Historial' className={styles.group}>
              <h4>Historial</h4>
              <dl>
                <div><dt>Vinculado</dt><dd>{exactWithRelative(device.createdAt)}</dd></div>
                {revoked && <div><dt>Revocado</dt><dd>{exactWithRelative(device.revokedAt)}</dd></div>}
              </dl>
            </section>
          )}
        </div>

        {canManage && !main && !revoked && (
          mode === 'rename'
            ? (
              <form
                className={styles.rename}
                onKeyDown={(event) => { if (event.key === 'Escape' && !busy) { event.stopPropagation(); setName(device.name); setMode('view') } }}
                onSubmit={(event) => { event.preventDefault(); void save() }}
              >
                <InputHooks
                  autoFocus
                  density='compact'
                  error={validName ? undefined : `Escribe entre ${DEVICE_NAME_MIN} y ${DEVICE_NAME_MAX} caracteres`}
                  maxLength={DEVICE_NAME_MAX}
                  name={`device-name-${device.id}`}
                  onChange={(event) => { setName(event.target.value) }}
                  title='Nombre del dispositivo'
                  value={name}
                />
                <div className={styles.actions}>
                  <Button borderRadius='10px' disabled={!validName || busy} loading={busy} primary size='small' type='submit' width='auto'>Guardar</Button>
                  <Button borderRadius='10px' disabled={busy} neutral onClick={() => { setName(device.name); setMode('view') }} size='small' type='button' width='auto'>Cancelar</Button>
                </div>
                {renameError !== null && <p className={styles.error} role='alert'>{renameError}</p>}
              </form>
              )
            : (
              <div className={styles.actions}>
                <Button aria-label={`Renombrar ${device.name}`} borderRadius='10px' disabled={busy} neutral onClick={() => { setMode('rename') }} size='small' type='button' width='auto'>Renombrar</Button>
                <Button aria-label={`Revocar ${device.name}`} borderRadius='10px' destructive disabled={busy} onClick={() => { setMode('confirm') }} size='small' type='button' width='auto'>Revocar</Button>
              </div>
              )
        )}
      </div>
      </Options>

      {mode === 'confirm' && !revoked && (
        <AwesomeModal
          customHeight='min-content'
          footer={false}
          header
          onCancel={() => { if (!busy) setMode('view') }}
          onHide={() => { if (!busy) setMode('view') }}
          padding='20px'
          preventClose={busy}
          show
          size='small'
          title={`Revocar «${device.name}»`}
        >
          <div aria-label={`Confirmar revocación de ${device.name}`} className={styles.confirm} role='group'>
            {device.current === true && <p className={styles.warning}>Es el dispositivo que estás usando: tu sesión aquí se cerrará.</p>}
            <p>
              Se cerrarán las sesiones abiertas en este dispositivo
              {users.length > 0 ? ` (${users.map(personName).join(', ')})` : ''}.
            </p>
            {revokeNote != null && <p>{revokeNote}</p>}
            <p className={styles.muted}>Podrás volver a vincularlo más adelante con un código nuevo.</p>
            {revokeError !== null && <p className={styles.error} role='alert'>{revokeError}</p>}
            <div className={styles.confirm_actions}>
              <Button borderRadius='10px' disabled={busy} neutral onClick={() => { setMode('view') }} type='button' width='auto'>Cancelar</Button>
              <Button borderRadius='10px' destructive disabled={busy} loading={busy} onClick={() => { void confirmRevoke() }} primary type='button' width='auto'>
                {revokeError !== null ? 'Reintentar' : 'Revocar dispositivo'}
              </Button>
            </div>
          </div>
        </AwesomeModal>
      )}
    </li>
  )
})

/**
 * Devices allowed into the store from the local network: compact rows with platform, pairing,
 * session and last confirmed connection, plus an expandable detail with rename and revoke.
 * Presentational: the screen performs the operations.
 */
export const PairedDeviceList: React.FC<PairedDeviceListProps> = ({
  devices,
  loading = false,
  error = false,
  onRetry,
  canManage = false,
  emptyTitle = 'Ningún dispositivo vinculado',
  emptyDescription = 'Usa «Vincular dispositivo» para conectar el primero con un código de un solo uso.',
  ariaLabel = 'Dispositivos vinculados',
  busyId = null,
  actionError = null,
  revokeNote,
  onRename,
  onRevoke
}) => {
  if (loading) {
    return (
      <div aria-busy='true' aria-label={`Cargando ${ariaLabel.toLowerCase()}`} className={styles.list} role='status'>
        <Skeleton height={76} margin='0' />
        <Skeleton height={76} margin='0' />
      </div>
    )
  }

  if (error) {
    return (
      <ContextualEmptyState
        actions={onRetry != null ? [{ id: 'retry', label: 'Reintentar', onClick: onRetry, variant: 'secondary' }] : undefined}
        appearance='outlined'
        description='Revisa la conexión con el equipo principal y vuelve a intentarlo.'
        icon={deviceKindIcons.Desktop}
        layout='stacked'
        reason='error'
        title='No pudimos cargar los dispositivos'
        tone='error'
      />
    )
  }

  if (devices.length === 0) {
    return (
      <ContextualEmptyState
        appearance='outlined'
        description={emptyDescription}
        icon={deviceKindIcons.Desktop}
        layout='stacked'
        reason='no-data'
        title={emptyTitle}
      />
    )
  }

  return (
    <ul aria-label={ariaLabel} className={styles.list}>
      {devices.map(device => (
        <DeviceRow
          actionError={actionError?.id === device.id ? actionError : null}
          busy={busyId === device.id}
          canManage={canManage}
          device={device}
          key={device.id}
          onRename={onRename}
          onRevoke={onRevoke}
          revokeNote={revokeNote}
        />
      ))}
    </ul>
  )
}
