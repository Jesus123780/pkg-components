'use client'

import { memo } from 'react'
import { Button, Icon, StatusTag, type StatusTone } from '../../atoms'
import styles from './PushSetupCard.module.css'

/** Native notices of the desktop app, controlled by its main process. */
export interface DesktopNoticesControl {
  /** null while the state is being read. */
  state: { supported: boolean, enabled: boolean } | null
  busy: boolean
  error: string | null
  setEnabled: (enabled: boolean) => Promise<void> | void
  sendTest: () => Promise<void> | void
}

export interface PushSetupCardProps {
  headingId: string
  /** When present the card manages native notices and ignores every Web Push prop. */
  desktopNotices?: DesktopNoticesControl
  userConsent?: NotificationPermission
  pushNotificationSupported: boolean
  userSubscription?: PushSubscription | null
  pushServerSubscriptionId?: string | null
  onClickAskUserPermission?: () => Promise<void> | void
  onClickSubscribeToPushNotification?: () => Promise<void> | void
  /** Legacy prop name. Prefer onClickSubscribeToPushNotification. */
  onClickSusbribeToPushNotification?: () => Promise<void> | void
  onClickSendSubscriptionToPushServer?: () => Promise<void> | void
  onClickSendNotification?: (notification?: any) => Promise<void> | void
  onClickEnablePushNotifications?: () => Promise<void> | void
  loadingPush?: boolean
  errorPush?: Error | null
}

export type PushState = 'unsupported' | 'blocked' | 'active' | 'pending' | 'inactive'

const STATE_TAG: Record<PushState, { label: string, tone: StatusTone }> = {
  unsupported: { label: 'No disponible', tone: 'expired' },
  blocked: { label: 'Bloqueadas', tone: 'failed' },
  active: { label: 'Activas', tone: 'success' },
  pending: { label: 'Incompletas', tone: 'pending' },
  inactive: { label: 'Desactivadas', tone: 'expired' }
}

/** Push setup: browser permission, device subscription and server registration. */
const WebPushCard = ({
  headingId,
  userConsent,
  pushNotificationSupported,
  userSubscription,
  pushServerSubscriptionId,
  onClickAskUserPermission,
  onClickSubscribeToPushNotification,
  onClickSusbribeToPushNotification,
  onClickSendSubscriptionToPushServer,
  onClickSendNotification,
  onClickEnablePushNotifications,
  loadingPush = false,
  errorPush
}: Omit<PushSetupCardProps, 'desktopNotices'>): React.ReactElement => {
  const isConsentGranted = userConsent === 'granted'
  const hasBrowserSubscription = Boolean(userSubscription)
  const hasServerSubscription = Boolean(pushServerSubscriptionId)
  const canSendTest = hasBrowserSubscription && hasServerSubscription && isConsentGranted
  const pushState: PushState = !pushNotificationSupported
    ? 'unsupported'
    : userConsent === 'denied'
      ? 'blocked'
      : canSendTest ? 'active' : isConsentGranted ? 'pending' : 'inactive'

  const handleEnableNotifications = async (): Promise<void> => {
    if (loadingPush) return

    // Preferred atomic flow: permission -> browser subscription -> backend persistence.
    if (onClickEnablePushNotifications != null) {
      await onClickEnablePushNotifications()
      return
    }

    // Backward-compatible flow for consumers not yet using the updated hook.
    if (!isConsentGranted) {
      if (onClickAskUserPermission == null) return
      // Request permission first; let React refresh the props before the next step.
      await onClickAskUserPermission()
      return
    }
    if (!hasBrowserSubscription) {
      const subscribe = onClickSubscribeToPushNotification ?? onClickSusbribeToPushNotification
      if (subscribe != null) await subscribe()
    }
    if (!hasServerSubscription && onClickSendSubscriptionToPushServer != null) {
      await onClickSendSubscriptionToPushServer()
    }
  }

  const handleSendTest = async (): Promise<void> => {
    if (loadingPush || onClickSendNotification == null) return
    await onClickSendNotification({
      title: 'Notificación de prueba',
      description: 'Tu aplicación está configurada para recibir notificaciones push.',
      url: '/'
    })
  }

  const description = loadingPush && !pushNotificationSupported
    ? 'Comprobando compatibilidad del navegador…'
    : !pushNotificationSupported
        ? 'Este navegador no las admite. Usa HTTPS o localhost en un navegador compatible.'
        : userConsent === 'denied'
          ? 'Bloqueadas en el navegador. Permítelas desde los permisos del sitio.'
          : canSendTest
            ? 'Este dispositivo recibe avisos.'
            : isConsentGranted
              ? 'Falta registrar este dispositivo para recibir avisos.'
              : 'Recibe novedades y actualizaciones en este dispositivo.'

  const steps = [
    { label: 'Permiso del navegador', done: isConsentGranted },
    { label: 'Suscripción del dispositivo', done: hasBrowserSubscription },
    { label: 'Registro en el servidor', done: hasServerSubscription }
  ]
  const tag = STATE_TAG[pushState]
  const canConfigure = pushState !== 'unsupported' && pushState !== 'blocked'

  return (
    <section className={styles.card} data-state={pushState} aria-labelledby={headingId}>
      <div className={styles.head}>
        <span className={styles.icon} aria-hidden='true'>
          <Icon icon='IconNotification' size={16} color='currentColor' />
        </span>
        <h3 id={headingId} className={styles.title}>Notificaciones push</h3>
        <span role='status' className={styles.tag}><StatusTag tone={tag.tone} label={tag.label} size='sm' hideIcon /></span>
      </div>

      <p className={styles.description}>{description}</p>

      {pushState === 'pending' && (
        <ul className={styles.steps} aria-label='Estado de la configuración'>
          {steps.map(step => (
            <li key={step.label} data-done={step.done}>
              <span className={styles.stepIcon} aria-hidden='true'>
                {step.done ? <Icon icon='IconMiniCheck' size={9} color='currentColor' /> : null}
              </span>
              <span>{step.label}</span>
              <span className={styles.stepState}>{step.done ? 'Listo' : 'Pendiente'}</span>
            </li>
          ))}
        </ul>
      )}

      {errorPush != null && <p className={styles.error} role='alert'>{errorPush.message}</p>}

      {canConfigure && !canSendTest && (
        <Button
          primary
          className={styles.primaryAction}
          disabled={loadingPush}
          loading={false}
          onClick={() => { void handleEnableNotifications() }}
          padding='8px 16px'
          borderRadius='8px'
          title={isConsentGranted ? 'Completar configuración' : 'Activar notificaciones'}
          type='button'
        >
          {loadingPush ? 'Procesando…' : isConsentGranted ? 'Completar configuración' : 'Activar notificaciones'}
        </Button>
      )}

      {canConfigure && canSendTest && (
        <button
          type='button'
          className={styles.ghostAction}
          disabled={loadingPush || onClickSendNotification == null}
          onClick={() => { void handleSendTest() }}
        >
          {loadingPush ? 'Enviando…' : 'Enviar prueba'}
        </button>
      )}
    </section>
  )
}

const DesktopNoticesCard = ({ headingId, control }: { headingId: string, control: DesktopNoticesControl }): React.ReactElement => {
  const { state, busy, error, setEnabled, sendTest } = control
  const unsupported = state?.supported === false
  const enabled = state?.enabled ?? false
  const tag = STATE_TAG[unsupported ? 'unsupported' : enabled ? 'active' : 'inactive']
  return (
    <section className={styles.card} data-state={enabled ? 'active' : 'inactive'} aria-labelledby={headingId}>
      <div className={styles.head}>
        <span className={styles.icon} aria-hidden='true'>
          <Icon icon='IconNotification' size={16} color='currentColor' />
        </span>
        <h3 id={headingId} className={styles.title}>Avisos de este equipo</h3>
        {state !== null && <span role='status' className={styles.tag}><StatusTag tone={tag.tone} label={tag.label} size='sm' hideIcon /></span>}
      </div>
      <p className={styles.description}>
        {unsupported
          ? 'Este sistema no admite avisos.'
          : enabled
            ? 'Este equipo avisa ventas, devoluciones, caja, stock y facturas.'
            : 'Recibe avisos del sistema sobre ventas, devoluciones, caja, stock y facturas.'}
      </p>
      {error !== null && <p className={styles.error} role='alert'>{error}</p>}
      {state?.supported === true && !enabled && (
        <Button
          primary
          className={styles.primaryAction}
          disabled={busy}
          loading={false}
          onClick={() => { void setEnabled(true) }}
          padding='8px 16px'
          borderRadius='8px'
          title='Activar avisos'
          type='button'
        >
          {busy ? 'Procesando…' : 'Activar avisos'}
        </Button>
      )}
      {enabled && (
        <button type='button' className={styles.ghostAction} disabled={busy} onClick={() => { void sendTest() }}>
          {busy ? 'Enviando…' : 'Enviar prueba'}
        </button>
      )}
    </section>
  )
}

/** Desktop app: native notices. Browser: Web Push. */
export const PushSetupCard = memo(function PushSetupCard ({ desktopNotices, ...props }: PushSetupCardProps) {
  return desktopNotices != null
    ? <DesktopNoticesCard headingId={props.headingId} control={desktopNotices} />
    : <WebPushCard {...props} />
})
