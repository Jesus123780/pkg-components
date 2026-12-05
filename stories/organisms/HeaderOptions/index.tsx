'use client'

import Link from 'next/link'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Icon,
  Overline
} from '../../atoms'
import { FinancialActivityList, type FinancialActivityEntry, ToggleSwitch } from '../../molecules'
import { getGlobalStyle } from '../../../helpers'
import { LogoutConfirmDialog } from '../Aside/LogoutConfirmDialog'
import { type AsideUser, getDisplayName, getInitials } from '../Aside/UserMenu'
import styles from './styles.module.css'

interface OptionsProps {
  compact?: boolean
  userConsent?: NotificationPermission
  pushNotificationSupported: boolean
  userSubscription?: PushSubscription | null
  pushServerSubscriptionId?: string | null
  countOrders: number
  theme: 'light' | 'dark'
  toggleTheme: () => void
  onClickLogout: () => Promise<void> | void
  /** Identity shown in the logout confirmation (same dialog as the side menu). */
  logoutUser?: AsideUser | null
  onClickAskUserPermission?: () => Promise<void> | void
  onClickSubscribeToPushNotification?: () => Promise<void> | void
  /** Legacy prop name. Prefer onClickSubscribeToPushNotification. */
  onClickSusbribeToPushNotification?: () => Promise<void> | void
  onClickSendSubscriptionToPushServer?: () => Promise<void> | void
  onClickSendNotification?: (notification?: any) => Promise<void> | void
  onClickEnablePushNotifications?: () => Promise<void> | void
  loadingPush?: boolean
  errorPush?: Error | null
  setIsOpenOrder: (state: boolean) => void
  /** Refunds and cancellations (getFinancialActivity). */
  financialActivity?: readonly FinancialActivityEntry[]
  financialActivityLoading?: boolean
  onOpenSale?: (saleReference: string) => void
  /** Scopes the "seen" mark per store and user on this device. */
  activitySeenKey?: string
  /** Destination of the "Configuración" shortcut; `null` hides it (no access). */
  settingsHref?: string | null
  /** Orders bell (pending orders panel). Hide it when the role cannot read orders. */
  showOrders?: boolean
  /** Activity center (push setup + financial activity). Hide it when the role sees neither. */
  showActivity?: boolean
  /** Financial activity list inside the activity center. */
  showFinancialActivity?: boolean
}

type PushState = 'unsupported' | 'blocked' | 'active' | 'pending' | 'inactive'

const PUSH_STATE_LABEL: Record<PushState, string> = {
  unsupported: 'No disponible',
  blocked: 'Bloqueadas',
  active: 'Activas',
  pending: 'Incompletas',
  inactive: 'Desactivadas'
}

const readSeen = (key: string): number => {
  try { return Number(window.localStorage.getItem(key) ?? 0) || 0 } catch { return 0 }
}
const writeSeen = (key: string, value: number): void => {
  try { window.localStorage.setItem(key, String(value)) } catch { /* private mode: the mark lives in memory only */ }
}

export const Options = ({
  compact = false,
  userConsent,
  pushNotificationSupported,
  userSubscription,
  pushServerSubscriptionId,
  countOrders,
  theme,
  toggleTheme,
  onClickLogout,
  logoutUser,
  onClickAskUserPermission,
  onClickSubscribeToPushNotification,
  onClickSusbribeToPushNotification,
  onClickSendSubscriptionToPushServer,
  onClickSendNotification,
  onClickEnablePushNotifications,
  loadingPush = false,
  errorPush,
  setIsOpenOrder,
  financialActivity = [],
  financialActivityLoading = false,
  onOpenSale,
  activitySeenKey = 'venty:financial-activity:seen',
  settingsHref = '/configuration',
  showOrders = true,
  showActivity = true,
  showFinancialActivity = true
}: OptionsProps) => {
  const [panelOpen, setPanelOpen] = useState(false)
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const closePanel = useCallback(() => {
    setPanelOpen(false)
    triggerRef.current?.focus()
  }, [])
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [seenUntil, setSeenUntil] = useState(0)
  useEffect(() => { setSeenUntil(readSeen(activitySeenKey)) }, [activitySeenKey])
  const unseenIds = useMemo(() => new Set((showActivity && showFinancialActivity ? financialActivity : [])
    .filter(item => Date.parse(item.occurredAt) > seenUntil).map(item => item.id)), [financialActivity, seenUntil, showActivity, showFinancialActivity])
  // Opening the panel marks everything shown as seen (the "Nuevo" marks stay visible until it closes).
  useEffect(() => {
    if (!panelOpen || !showActivity || !showFinancialActivity || financialActivity.length === 0) return
    const newest = Math.max(...financialActivity.map(item => Date.parse(item.occurredAt) || 0))
    if (newest > readSeen(activitySeenKey)) writeSeen(activitySeenKey, newest)
  }, [panelOpen, financialActivity, activitySeenKey, showActivity, showFinancialActivity])
  useEffect(() => { if (!panelOpen) setSeenUntil(readSeen(activitySeenKey)) }, [panelOpen, activitySeenKey])
  const isConsentGranted = userConsent === 'granted'
  const hasBrowserSubscription = Boolean(userSubscription)
  const hasServerSubscription = Boolean(pushServerSubscriptionId)
  const canSendTest = hasBrowserSubscription && hasServerSubscription && isConsentGranted
  const pushState: PushState = !pushNotificationSupported
    ? 'unsupported'
    : userConsent === 'denied'
      ? 'blocked'
      : canSendTest ? 'active' : isConsentGranted ? 'pending' : 'inactive'

  useEffect(() => {
    if (!panelOpen) return
    if (!showActivity && !compact) {
      setPanelOpen(false)
      return
    }
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') {
        event.preventDefault()
        closePanel()
      } else if (event.key === 'Tab') {
        const controls = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('button, input, a[href], [tabindex]') ?? [])
          .filter(control => !control.matches(':disabled') && control.tabIndex >= 0 && control.getClientRects().length > 0)
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && (document.activeElement === first || !panelRef.current?.contains(document.activeElement))) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && (document.activeElement === last || !panelRef.current?.contains(document.activeElement))) {
          event.preventDefault()
          first?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closePanel, compact, panelOpen, showActivity])

  const handleEnableNotifications = async (): Promise<void> => {
    if (loadingPush) return

    // Preferred atomic flow: permission -> browser subscription -> backend persistence.
    if (onClickEnablePushNotifications) {
      await onClickEnablePushNotifications()
      return
    }

    // Backward-compatible flow for consumers not yet using the updated hook.
    if (!isConsentGranted) {
      if (!onClickAskUserPermission) return
      // Request permission first; let React refresh the props before the next step.
      await onClickAskUserPermission()
      return
    }
    if (!hasBrowserSubscription) {
      const subscribe = onClickSubscribeToPushNotification || onClickSusbribeToPushNotification
      if (subscribe) await subscribe()
    }
    if (!hasServerSubscription && onClickSendSubscriptionToPushServer) {
      await onClickSendSubscriptionToPushServer()
    }
  }

  const handleSendTest = async (): Promise<void> => {
    if (loadingPush || !onClickSendNotification) return
    await onClickSendNotification({
      title: 'Notificación de prueba',
      description: 'Tu aplicación está configurada para recibir notificaciones push.',
      url: '/'
    })
  }

  const permissionDescription = loadingPush && !pushNotificationSupported
    ? 'Comprobando la compatibilidad del navegador...'
    : !pushNotificationSupported
        ? 'Este navegador o contexto no admite notificaciones push. Usa HTTPS o localhost y un navegador compatible.'
        : userConsent === 'denied'
          ? 'El permiso está bloqueado en el navegador. Habilítalo desde los permisos del sitio.'
          : canSendTest
            ? 'Las notificaciones están activas y sincronizadas con el servidor.'
            : isConsentGranted
              ? 'El permiso está concedido. Completa la suscripción para registrar este dispositivo.'
              : 'Activa las notificaciones para recibir novedades y actualizaciones.'

  const themeControl = (
    <ToggleSwitch
      checked={theme === 'dark'}
      label='Tema oscuro'
      onChange={toggleTheme}
      successColor='white'
      iconLeft='IconSun'
      iconRight='IconMoon'
      size={compact ? 'small' : 'medium'}
    />
  )
  const settingsLink = settingsHref != null && (
    <Link className={styles.footerLink} href={settingsHref} onClick={closePanel}>
      <Icon icon='IconConfig' size={18} color='var(--color-icons-primary)' />
      <span>Configuración</span>
      <span className={styles.chevron} aria-hidden='true'>›</span>
    </Link>
  )

  return (
    <div className={`${styles.container} ${compact ? styles.compact : ''}`}>
      <Overline show={panelOpen} onClick={closePanel} />

      {showOrders && <button
        type='button'
        className={`${styles.buttonOption} ${styles.inlineOrders}`}
        onClick={() => setIsOpenOrder(true)}
        aria-label={`Abrir pedidos${countOrders ? ` (${countOrders} pendientes)` : ''}`}
      >
        <Icon icon='IconNotification' size={25} color={getGlobalStyle('--color-icons-primary')} />
        {countOrders > 0 && (
          <span className={styles.notificationCount} aria-label={`${countOrders} pedidos pendientes`}>
            {countOrders}
          </span>
        )}
      </button>}

      {!compact && (
        <button
          type='button'
          className={styles.buttonOption}
          onClick={() => setConfirmLogout(true)}
          aria-label='Cerrar sesión'
          aria-haspopup='dialog'
        >
          <Icon icon='IconLogout' size={20} color={getGlobalStyle('--color-icons-primary')} />
        </button>
      )}

      <LogoutConfirmDialog
        open={confirmLogout}
        user={logoutUser != null ? { displayName: getDisplayName(logoutUser), email: logoutUser.email, avatar: logoutUser.avatar, initials: getInitials(getDisplayName(logoutUser)) } : null}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          try { await onClickLogout() } finally { setConfirmLogout(false) }
        }}
      />

      {(showActivity || compact) && <button
        type='button'
        className={styles.buttonOption}
        ref={triggerRef}
        onClick={() => { if (panelOpen) closePanel(); else setPanelOpen(true) }}
        aria-label={showActivity ? `Abrir notificaciones y acciones${unseenIds.size ? ` (${unseenIds.size} nuevas)` : ''}` : 'Abrir acciones del encabezado'}
        aria-haspopup='dialog'
        aria-controls={panelId}
        title={showActivity ? 'Centro de actividad y acciones' : 'Acciones del encabezado'}
        aria-expanded={panelOpen}
      >
        <Icon
          icon='IconDotsVertical'
          size={20}
          color={getGlobalStyle('--color-icons-primary')}
        />
        {unseenIds.size > 0 && (
          <span className={styles.notificationCount} aria-hidden='true'>{unseenIds.size}</span>
        )}
      </button>}

      {!compact && <div className={`${styles.buttonOption} ${styles.inlineTheme}`}>{themeControl}</div>}

      <div
        className={styles.panel}
        id={panelId}
        hidden={!panelOpen}
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby={`${panelId}-title`}
      >
        <header className={styles.panelHeader}>
          <h2 id={`${panelId}-title`} className={styles.panelTitle}>{showActivity ? 'Centro de actividad' : 'Acciones del encabezado'}</h2>
          <button
            type='button'
            className={styles.iconButton}
            ref={closeRef}
            onClick={closePanel}
            aria-label='Cerrar panel'
          >
            <Icon icon='IconCancel' size={14} color={getGlobalStyle('--color-icons-gray')} />
          </button>
        </header>

        {compact && <div className={styles.panelActions}>
          {showOrders && (
            <button type='button' className={`${styles.footerLink} ${styles.panelOrders}`} onClick={() => { closePanel(); setIsOpenOrder(true) }}>
              <Icon icon='IconNotification' size={18} color='var(--color-icons-primary)' />
              <span>Abrir pedidos{countOrders > 0 ? ` (${countOrders} pendientes)` : ''}</span>
            </button>
          )}
          <div className={styles.footerLink}>{themeControl}</div>
          {settingsLink}
          <button
            type='button'
            className={styles.footerLink}
            aria-haspopup='dialog'
            onClick={() => { closePanel(); setConfirmLogout(true) }}
          >
            <Icon icon='IconLogout' size={18} color='var(--color-icons-primary)' />
            <span>Cerrar sesión</span>
          </button>
        </div>}

        {showActivity && <section className={styles.card} aria-labelledby={`${panelId}-push`}>
          <div className={styles.cardHead}>
            <span className={styles.iconBubble} aria-hidden='true'>
              <Icon icon='IconNotification' size={18} color={getGlobalStyle('--color-icons-primary')} />
            </span>
            <div className={styles.cardText}>
              <div className={styles.cardTitleRow}>
                <h3 id={`${panelId}-push`} className={styles.cardTitle}>Notificaciones push</h3>
                <span className={styles.pill} data-state={pushState} role='status'>{PUSH_STATE_LABEL[pushState]}</span>
              </div>
              <p className={styles.cardDescription}>{permissionDescription}</p>
            </div>
          </div>

          {isConsentGranted && (hasBrowserSubscription || hasServerSubscription) && (
            <ul className={styles.chips} aria-label='Estado de la suscripción'>
              <li data-ok={hasBrowserSubscription}>Dispositivo {hasBrowserSubscription ? 'suscrito' : 'pendiente'}</li>
              <li data-ok={hasServerSubscription}>Servidor {hasServerSubscription ? 'sincronizado' : 'pendiente'}</li>
            </ul>
          )}

          {errorPush && <p className={styles.error} role='alert'>{errorPush.message}</p>}

          {pushState !== 'unsupported' && pushState !== 'blocked' && (
            <div className={styles.actions}>
              {!canSendTest && (
                <button
                  type='button'
                  className={styles.primaryAction}
                  disabled={loadingPush}
                  onClick={() => { void handleEnableNotifications() }}
                >
                  {loadingPush ? 'Procesando…' : isConsentGranted ? 'Completar configuración' : 'Activar notificaciones'}
                </button>
              )}
              {canSendTest && (
                <button
                  type='button'
                  className={styles.secondaryAction}
                  disabled={loadingPush || !onClickSendNotification}
                  onClick={() => { void handleSendTest() }}
                >
                  {loadingPush ? 'Enviando…' : 'Enviar prueba'}
                </button>
              )}
            </div>
          )}
        </section>}

        {showActivity && showFinancialActivity && <section className={styles.activity} aria-labelledby={`${panelId}-activity`}>
          <div className={styles.sectionHeader}>
            <h3 id={`${panelId}-activity`} className={styles.cardTitle}>Actividad financiera</h3>
            {unseenIds.size > 0 && <span className={styles.pill} data-state='new'>{unseenIds.size} nuevas</span>}
          </div>
          <FinancialActivityList
            items={financialActivity}
            loading={financialActivityLoading}
            onOpenSale={onOpenSale === undefined ? undefined : (reference) => { closePanel(); onOpenSale(reference) }}
            unseenIds={unseenIds}
          />
        </section>}
        {!compact && settingsLink}
      </div>
    </div>
  )
}
