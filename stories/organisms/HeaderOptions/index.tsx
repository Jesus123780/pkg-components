'use client'

import Link from 'next/link'
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Icon,
  Overline,
  Tooltip
} from '../../atoms'
import { FinancialActivityList, type FinancialActivityEntry, ToggleSwitch } from '../../molecules'
import { getGlobalStyle } from '../../../helpers'
import { LogoutConfirmDialog } from '../Aside/LogoutConfirmDialog'
import { type AsideUser, getDisplayName, getInitials } from '../Aside/UserMenu'
import { type DesktopNoticesControl, PushSetupCard } from './PushSetupCard'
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
  /** Desktop app: native order notices instead of Web Push. */
  desktopNotices?: DesktopNoticesControl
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
  desktopNotices,
  loadingPush = false,
  errorPush,
  setIsOpenOrder,
  financialActivity = [],
  financialActivityLoading = false,
  onOpenSale,
  activitySeenKey = 'pos:financial-activity:seen',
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
  // Closing with the pointer still returns focus to the trigger (a11y) but keeps its
  // tooltip and focus ring quiet until the user moves on or uses the keyboard.
  const [quietTrigger, setQuietTrigger] = useState(false)
  const closePanel = useCallback((byPointer: boolean = false) => {
    setPanelOpen(false)
    setQuietTrigger(byPointer)
    triggerRef.current?.focus()
  }, [])
  const handleOpenSale = useMemo(() => onOpenSale === undefined
    ? undefined
    : (reference: string) => { closePanel(); onOpenSale(reference) }, [closePanel, onOpenSale])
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
    <Link className={styles.footerLink} href={settingsHref} onClick={() => closePanel(true)}>
      <Icon icon='IconConfig' size={18} color='var(--color-icons-primary)' />
      <span>Configuración</span>
      <span className={styles.chevron} aria-hidden='true'>›</span>
    </Link>
  )

  // Icon-only triggers get a visible name on pointer devices; touch/compact layouts skip it.
  const withTip = (text: string, node: React.ReactElement): React.ReactElement => compact
    ? node
    : <span className={styles.tip}><Tooltip text={text} position='bottom'>{node}</Tooltip></span>

  return (
    <div className={`${styles.container} ${compact ? styles.compact : ''}`}>
      <Overline show={panelOpen} onClick={() => closePanel(true)} />

      {showOrders && withTip(countOrders > 0 ? `Pedidos · ${countOrders} pendientes` : 'Pedidos', <button
        type='button'
        className={`${styles.buttonOption} ${styles.inlineOrders}`}
        onClick={() => setIsOpenOrder(true)}
        aria-label={`Abrir pedidos${countOrders > 0 ? ` (${countOrders} pendientes)` : ''}`}
      >
        <Icon icon='IconTicket' size={24} color={getGlobalStyle('--color-icons-primary')} />
        {countOrders > 0 && (
          <span className={styles.notificationCount} aria-label={`${countOrders} pedidos pendientes`}>
            {countOrders}
          </span>
        )}
      </button>)}

      {!compact && withTip('Cerrar sesión', (
        <button
          type='button'
          className={styles.buttonOption}
          onClick={() => setConfirmLogout(true)}
          aria-label='Cerrar sesión'
          aria-haspopup='dialog'
        >
          <Icon icon='IconLogout' size={20} color={getGlobalStyle('--color-icons-primary')} />
        </button>
      ))}

      <LogoutConfirmDialog
        open={confirmLogout}
        user={logoutUser != null ? { displayName: getDisplayName(logoutUser), email: logoutUser.email, avatar: logoutUser.avatar, initials: getInitials(getDisplayName(logoutUser)) } : null}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          try { await onClickLogout() } finally { setConfirmLogout(false) }
        }}
      />

      {(showActivity || compact) && withTip(showActivity ? (unseenIds.size > 0 ? `Centro de actividad · ${unseenIds.size} nuevas` : 'Centro de actividad') : 'Más acciones', <button
        type='button'
        className={styles.buttonOption}
        ref={triggerRef}
        onClick={(event) => { if (panelOpen) closePanel(event.detail > 0); else setPanelOpen(true) }}
        onBlur={() => setQuietTrigger(false)}
        onKeyDown={() => setQuietTrigger(false)}
        data-quiet={quietTrigger}
        aria-label={showActivity ? `Abrir notificaciones y acciones${unseenIds.size > 0 ? ` (${unseenIds.size} nuevas)` : ''}` : 'Abrir acciones del encabezado'}
        aria-haspopup='dialog'
        aria-controls={panelId}
        aria-expanded={panelOpen}
      >
        <Icon
          icon={showActivity ? 'IconActivityCenter' : 'IconDotsVertical'}
          size={showActivity ? 24 : 20}
          color={getGlobalStyle('--color-icons-primary')}
        />
        {unseenIds.size > 0 && (
          <span className={styles.notificationCount} aria-hidden='true'>{unseenIds.size}</span>
        )}
      </button>)}

      {!compact && withTip(theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro', <div className={`${styles.buttonOption} ${styles.inlineTheme}`}>{themeControl}</div>)}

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
            onClick={(event) => closePanel(event.detail > 0)}
            aria-label='Cerrar panel'
          >
            <Icon icon='IconX' size={18} color='currentColor' />
          </button>
        </header>

        <div className={styles.panelBody}>
          {compact && <div className={styles.panelActions}>
            {showOrders && (
              <button type='button' className={`${styles.footerLink} ${styles.panelOrders}`} onClick={() => { closePanel(); setIsOpenOrder(true) }}>
                <Icon icon='IconTicket' size={18} color='var(--color-icons-primary)' />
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

          {showActivity && (
            <PushSetupCard
              headingId={`${panelId}-push`}
              userConsent={userConsent}
              pushNotificationSupported={pushNotificationSupported}
              userSubscription={userSubscription}
              pushServerSubscriptionId={pushServerSubscriptionId}
              onClickAskUserPermission={onClickAskUserPermission}
              onClickSubscribeToPushNotification={onClickSubscribeToPushNotification}
              onClickSusbribeToPushNotification={onClickSusbribeToPushNotification}
              onClickSendSubscriptionToPushServer={onClickSendSubscriptionToPushServer}
              onClickSendNotification={onClickSendNotification}
              onClickEnablePushNotifications={onClickEnablePushNotifications}
              desktopNotices={desktopNotices}
              loadingPush={loadingPush}
              errorPush={errorPush}
            />
          )}

          {showActivity && showFinancialActivity && <section className={styles.activity} aria-labelledby={`${panelId}-activity`}>
            <div className={styles.sectionHeader}>
              <h3 id={`${panelId}-activity`} className={styles.sectionTitle}>Actividad financiera</h3>
              {unseenIds.size > 0 && <span className={styles.newCount}>{unseenIds.size} {unseenIds.size === 1 ? 'nueva' : 'nuevas'}</span>}
            </div>
            <FinancialActivityList
              items={financialActivity}
              loading={financialActivityLoading}
              onOpenSale={handleOpenSale}
              unseenIds={unseenIds}
            />
          </section>}
          {!compact && settingsLink}
        </div>
      </div>
    </div>
  )
}
