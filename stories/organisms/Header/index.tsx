'use client'

import Link from 'next/link'
import React from 'react'
import {
  Column,
  Divider,
  Icon,
  Row,
  Button,
  Text
} from '../../atoms'
import { AwesomeModal } from '../../organisms'
import type { FinancialActivityEntry } from '../../molecules'
import { Options } from '../../organisms/HeaderOptions'
import type { DesktopNoticesControl } from '../HeaderOptions/PushSetupCard'
import { Burger } from './Burger'
import { getGlobalStyle } from '../../../helpers'
import { LOGO_COLOR } from '../../../assets/icons/logoPath'
import { MODAL_SIZES } from '../AwesomeModal/constanst'
import type { AsideUser } from '../Aside/UserMenu'
import styles from './styles.module.css'

export interface HeaderProps {
  /** Desktop app: native order notices instead of Web Push. */
  desktopNotices?: DesktopNoticesControl
  errorPush?: Error | null
  loadingPush?: boolean
  pushNotificationSupported?: boolean
  userConsent?: NotificationPermission
  userSubscription?: PushSubscription | null
  pushServerSubscriptionId?: string | null
  onClickAskUserPermission?: () => Promise<void> | void
  onClickSubscribeToPushNotification?: () => Promise<void> | void
  onClickSusbribeToPushNotification?: () => Promise<void> | void
  onClickSendSubscriptionToPushServer?: () => Promise<void> | void
  onClickSendNotification?: (notification?: any) => Promise<void> | void
  onClickEnablePushNotifications?: () => Promise<void> | void
  salesOpen?: boolean
  /** Hides the "Crear una venta" action when the user lacks orders:create. */
  canCreateSale?: boolean
  location?: unknown
  style?: React.CSSProperties
  /** Ventas de hoy. `null`: el usuario no puede ver el total y no se menciona. */
  count?: number | null
  countOrders?: number
  isMobile?: boolean
  loadingCount?: boolean
  onClickLogout?: () => Promise<void> | void
  /** Identity shown in the logout confirmation. */
  logoutUser?: AsideUser | null
  setIsOpenOrder?: (open: boolean) => void
  handleOpenMenu?: () => void
  setSalesOpen?: (open: boolean) => void
  onSalesIntent?: () => void
  toggleTheme?: () => void
  theme?: 'light' | 'dark'
  financialActivity?: readonly FinancialActivityEntry[]
  financialActivityLoading?: boolean
  onOpenSale?: (saleReference: string) => void
  activitySeenKey?: string
  /** Destination of the "Configuración" shortcut in the activity panel; `null` hides it. */
  settingsHref?: string | null
  /** Orders bell; hide it when the role cannot read orders. */
  showOrders?: boolean
  /** Activity center button and panel. */
  showActivity?: boolean
  /** Financial activity inside the activity center. */
  showFinancialActivity?: boolean
  /** Slot junto al logo para el selector de comercio (u otro contenido de contexto). */
  storeSlot?: React.ReactNode
  /** Merchant level indicator (Rewards); rendered before the header options. */
  levelSlot?: React.ReactNode
}

export const Header: React.FC<HeaderProps> = ({
  desktopNotices,
  errorPush = null,
  loadingPush = false,
  pushNotificationSupported = false,
  userConsent,
  userSubscription = null,
  pushServerSubscriptionId = null,
  onClickAskUserPermission = () => undefined,
  onClickSubscribeToPushNotification = () => undefined,
  onClickSusbribeToPushNotification,
  onClickSendSubscriptionToPushServer = () => undefined,
  onClickSendNotification = () => undefined,
  onClickEnablePushNotifications,
  salesOpen = false,
  location: _location,
  canCreateSale = true,
  style = {},
  count = 0,
  countOrders = 0,
  isMobile = false,
  loadingCount = false,
  onClickLogout = () => undefined,
  logoutUser = null,
  setIsOpenOrder = () => undefined,
  handleOpenMenu = () => undefined,
  setSalesOpen = () => undefined,
  onSalesIntent,
  toggleTheme = () => undefined,
  theme = 'light',
  financialActivity,
  financialActivityLoading,
  onOpenSale,
  activitySeenKey,
  settingsHref,
  showOrders,
  showActivity,
  showFinancialActivity,
  storeSlot,
  levelSlot
}) => {
  return (
    <div className={styles.header_container} style={style}>
      <AwesomeModal
        backdrop='static'
        borderRadius='10px'
        btnCancel={false}
        btnConfirm={false}
        footer={false}
        header={false}
        height='min-content'
        customHeight='min-content'
        onCancel={() => false}
        onHide={() => false}
        padding='30px'
        show={false}
        size={MODAL_SIZES.small}
        zIndex='9999'
      >
        <Column className={styles['modal-content']} alignItems='center'>
          <Row alignItems='center' justifyContent='center'>
            <Icon
              icon='IconInfo'
              size={20}
              color={getGlobalStyle('--color-primary-red')}
            />
            <Text size='2xl'>Tu sesión terminará pronto</Text>
          </Row>
          <Divider marginTop={getGlobalStyle('--spacing-4xl')} />
          <Row alignItems='center' justifyContent='space-between'>
            <Button onClick={() => undefined}>Cancelar</Button>
            <Button onClick={() => { void onClickLogout() }} primary>
              Cerrar sesión
            </Button>
          </Row>
        </Column>
      </AwesomeModal>

      <Row alignItems='center' className={styles.header_brand}>
        {isMobile && <Burger handleOpenMenu={handleOpenMenu} />}
        <Link className={styles.header_logo} href='/dashboard' aria-label='Ir al dashboard'>
          <span className={styles.header_logo_full}>
            <Icon
              icon='IconLogo'
              size={100}
              color={LOGO_COLOR}
            />
          </span>
          <span className={styles.header_logo_mark}>
            <Icon
              icon='IconLogoMark'
              size={36}
              color={LOGO_COLOR}
            />
          </span>
        </Link>
        {storeSlot != null && (
          <div className={styles.header_store}>{storeSlot}</div>
        )}
      </Row>

      <div className={styles.header_options}>
        {levelSlot}
        <Options
          compact={isMobile}
          countOrders={countOrders}
          theme={theme}
          toggleTheme={toggleTheme}
          onClickLogout={onClickLogout}
          logoutUser={logoutUser}
          setIsOpenOrder={setIsOpenOrder}
          userConsent={userConsent}
          pushNotificationSupported={pushNotificationSupported}
          userSubscription={userSubscription}
          pushServerSubscriptionId={pushServerSubscriptionId}
          desktopNotices={desktopNotices}
          loadingPush={loadingPush}
          errorPush={errorPush}
          onClickAskUserPermission={onClickAskUserPermission}
          onClickSubscribeToPushNotification={onClickSubscribeToPushNotification}
          onClickSusbribeToPushNotification={onClickSusbribeToPushNotification}
          onClickSendSubscriptionToPushServer={onClickSendSubscriptionToPushServer}
          onClickSendNotification={onClickSendNotification}
          onClickEnablePushNotifications={onClickEnablePushNotifications}
          financialActivity={financialActivity}
          financialActivityLoading={financialActivityLoading}
          onOpenSale={onOpenSale}
          activitySeenKey={activitySeenKey}
          settingsHref={settingsHref}
          showOrders={showOrders}
          showActivity={showActivity}
          showFinancialActivity={showFinancialActivity}
        />

        {canCreateSale && <button
          className={styles.button_action_sale}
          type='button'
          aria-label='Crear una venta'
          title='Crear una venta'
          onFocus={onSalesIntent}
          onPointerEnter={onSalesIntent}
          onClick={() => setSalesOpen(!salesOpen)}
        >
          <Icon
            color={getGlobalStyle('--color-primary-red')}
            icon='IconSales'
            size={40}
          />
          <span className={styles.sale_info}>
            <Text as='span' size='md' font='regular'>Crear una venta</Text>
            {count !== null && <span aria-hidden='true' className={styles.sale_divider} />}
            {count !== null && loadingCount && <Text as='span' font='light' size='sm'>Cargando...</Text>}
            {count !== null && !loadingCount && (
              <Text as='span' font='light' color='gray-dark' size='sm'>
                Total de ventas hoy {count}
              </Text>
            )}
          </span>
        </button>}
      </div>
    </div>
  )
}
