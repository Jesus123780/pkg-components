'use client'

import React, {
  type Dispatch,
  type SetStateAction,
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { useRouter } from 'next/navigation'
import { createPortal } from 'react-dom'
import {
  Button,
  Column,
  Icon,
  Icons,
  Text
} from '../../atoms'
import {
  NavigationButtons,
  Options,
  Pulse,
  ToggleSwitch
} from '../../molecules'
import { CustomLinkAside } from '../Aside/helpers'
import { Portal } from '../Portal'
import { getGlobalStyle } from '../../../utils'
import packageJson from '../../../package.json'
import {
  DragDropContext,
  Droppable,
  Draggable
} from 'react-beautiful-dnd'
import Link from 'next/link'
import clsx from 'clsx'
import styles from './styles.module.css'
import { AsideRecents } from './AsideRecents'
import { StoreAvatar } from './StoreAvatar'
import { UserMenu, type AsideUser, type UserMenuAccountGroup } from './UserMenu'
import { AsideSearch, type AsideSearchItem } from './AsideSearch'
import { AppRail, type AppRailItem } from './AppRail'

type DashboardPath =
  | `/dashboard/${string}/${string}` // para /dashboard/[business]/[id]
  | `/dashboard/${string}` // para /dashboard/[business]
  | '/dashboard'

interface MemoAsideProps {
  /** Store logo URL, shown in a circle above the store name. */
  storeLogoUrl?: string | null
  collapsed?: boolean
  isCollapsedMenu?: boolean
  dataStore?: any
  handleClick?: any
  handleOpenDeliveryTime?: any
  handleOpenGoal?: any
  isMobile?: boolean
  loading?: boolean
  salesOpen?: boolean
  connected: boolean
  setCollapsed?: any
  setShowComponentModal?: any
  version: string
  logicalVersion: string
  modules?: any[]
  setSalesOpen?: Dispatch<SetStateAction<boolean>>
  onDragEnd?: (result: any) => void
  isElectron?: boolean
  handleCollapsedMenu?: () => void
  pathname: DashboardPath | string
  /** Current query string (e.g. `tab=roles`), to tell apart entries that share a pathname. */
  search?: string
  setIsDragDisabled?: Dispatch<SetStateAction<boolean>>
  /**
   * Quick actions allowed for the active role (RBAC). Defaults to all, so
   * existing consumers keep their behaviour.
   */
  can?: Partial<AsideActions>
  /** Usuario actual: muestra el acceso a la cuenta en el pie del menú. */
  user?: AsideUser | null
  /** Destino de "Configuración" en el menú de la cuenta. */
  settingsHref?: string
  /** Destino opcional de "Mi perfil". */
  profileHref?: string
  onLogout?: () => void | Promise<void>
  /** Comercios para el submenú "cambiar de comercio" del menú de cuenta. */
  accountGroups?: UserMenuAccountGroup[]
  onSelectAccount?: (value: string) => void
  /** Acción "Agregar comercio". */
  onAddAccount?: () => void
}

const MemoAside: React.FC<MemoAsideProps> = ({
  isElectron = false,
  isMobile = false,
  pathname,
  search = '',
  version = '0.0.0',
  logicalVersion = '0.0.0',
  setCollapsed,
  salesOpen,
  connected = false,
  collapsed = false,
  isCollapsedMenu = false,
  dataStore = {
    storeName: '',
    idStore: '',
    uState: 1
  },
  modules = [],
  handleClick = (state: boolean) => state,
  handleOpenDeliveryTime = () => {},
  handleOpenGoal = () => {},
  setSalesOpen = () => {},
  handleCollapsedMenu = () => null,
  setShowComponentModal = () => {},
  setIsDragDisabled,
  onDragEnd = () => {},
  can: canProp,
  user,
  settingsHref,
  profileHref,
  onLogout,
  storeLogoUrl,
  accountGroups,
  onSelectAccount,
  onAddAccount
}) => {
  const panelCollapsed = !isMobile && isCollapsedMenu
  const mobileOpen = isMobile && collapsed
  const drawerRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [portalReady, setPortalReady] = useState(false)
  const closeMobile = (): void => { setCollapsed?.(false) }

  useEffect(() => { setPortalReady(true) }, [])

  useEffect(() => {
    if (!mobileOpen || !portalReady) return
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    const previousDrawerState = document.body.getAttribute('data-venty-mobile-aside')
    document.body.setAttribute('data-venty-mobile-aside', 'open')
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      if (previousDrawerState == null) document.body.removeAttribute('data-venty-mobile-aside')
      else document.body.setAttribute('data-venty-mobile-aside', previousDrawerState)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [mobileOpen, portalReady])

  const can: AsideActions = { ...ALL_ACTIONS, ...canProp }
  const hasQuickActions = can.createProduct || can.createCategory || can.createSale
  const [show, setShow] = useState(false)
  const quickId = useId()
  const quickRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const quickOpen = show && !salesOpen && !isMobile && !panelCollapsed
  // Anchored to the "Agregar nuevo" button (not a fixed top/left), so it
  // stays aligned whatever the height of the aside header above it.
  const [quickPos, setQuickPos] = useState<{ top: number, left: number } | null>(null)

  useLayoutEffect(() => {
    if (!quickOpen) return
    const place = (): void => {
      const trigger = triggerRef.current?.getBoundingClientRect()
      if (trigger == null) return
      const menuHeight = quickRef.current?.offsetHeight ?? 0
      // Top edge of the first item lines up with the button.
      const top = Math.max(8, Math.min(trigger.top - 36, window.innerHeight - menuHeight - 8))
      setQuickPos({ top, left: trigger.right + 12 })
    }
    place()
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('resize', place) }
  }, [quickOpen])

  useEffect(() => {
    setShow(false)
  }, [pathname, salesOpen, isMobile, panelCollapsed])

  useEffect(() => {
    if (!quickOpen) return
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && !quickRef.current?.contains(event.target) && !triggerRef.current?.contains(event.target)) setShow(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShow(false)
        triggerRef.current?.querySelector<HTMLElement>('button, a, [tabindex]')?.focus()
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [quickOpen])
  // El interruptor activa el modo de edición; fuera de ese modo se bloquea el arrastre.
  const [isEditingModules, setIsEditingModules] = useState(false)
  useEffect(() => {
    setIsDragDisabled?.(!isEditingModules)
  }, [isEditingModules, setIsDragDisabled])
  // Reordenar solo tiene sentido con el menú expandido (en colapsado el asa desplazaría los iconos).
  useEffect(() => {
    if (panelCollapsed || (isMobile && !mobileOpen)) setIsEditingModules(false)
  }, [panelCollapsed, isMobile, mobileOpen])
  const [active, setActive] = useState<string | false>(false)
  const [closedActiveGroup, setClosedActiveGroup] = useState<string | null>(null)
  useEffect(() => { setClosedActiveGroup(null) }, [pathname])

  interface DataStore {
    storeName: string
    idStore: string
    uState: number | string
  }

  const {
    storeName,
    uState
  }: DataStore = dataStore ?? {
    storeName: '',
    idStore: '',
    uState: 1
  }

  const handleOpenCreateProduct = (): void => {
    setShowComponentModal(3)
    handleClick(3)
    setShow(false)
  }

  const modulesArray = modules ?? []
  // Flat list of real pages in the menu (panel actions like `?time=true` excluded), for "Recientes".
  const navEntries = useMemo(() => (modules ?? []).flatMap((module: any) => [
    { path: String(module?.mPath ?? ''), name: String(module?.mName ?? ''), icon: module?.mIcon },
    ...(module?.subModules ?? []).map((item: any) => ({ path: String(item?.smPath ?? ''), name: String(item?.smName ?? ''), icon: item?.smIcon }))
  ]).filter(entry => entry.path !== '' && !entry.path.startsWith('?') && entry.name !== ''), [modules])
  const hasStore = typeof dataStore?.storeName === 'string' && dataStore.storeName.trim() !== '' &&
    typeof dataStore?.idStore === 'string' && dataStore.idStore.trim() !== ''

  useEffect(() => {
    function handleKeyDown (event: KeyboardEvent): void {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && !event.repeat && !(event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select')))) {
        event.preventDefault()
        setSalesOpen((prevState: boolean) => !prevState)
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [setSalesOpen])

  const handleMenu = (id: string): void => {
    setActive(prev => {
      return id === prev ? false : id
    })
  }

  // ---------- Búsqueda en el menú (⌘K / Ctrl K) ----------
  const router = useRouter()
  const [searchOpen, setSearchOpen] = useState(false)
  const lastLocation = useRef(`${pathname}?${search}`)
  useEffect(() => {
    const location = `${pathname}?${search}`
    if (lastLocation.current !== location && isMobile) setCollapsed?.(false)
    lastLocation.current = location
  }, [pathname, search, isMobile, setCollapsed])

  const [isMac, setIsMac] = useState(true)
  // Posición fija del tooltip: el Aside recorta (overflow hidden) cualquier cosa absoluta.
  const [tipStyle, setTipStyle] = useState<React.CSSProperties>({})
  const placeTip = (event: React.SyntheticEvent<HTMLButtonElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    setTipStyle(panelCollapsed
      ? { left: rect.right + 8, top: rect.top + rect.height / 2 }
      : { right: window.innerWidth - rect.right, top: rect.bottom + 8 })
  }

  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
    const platform = nav.userAgentData?.platform ?? nav.platform ?? nav.userAgent
    setIsMac(/mac|iphone|ipad|ipod/i.test(platform))
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(previous => !previous)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const shortcutKeys = isMac ? ['⌘', 'K'] : ['Ctrl', 'K']
  const shortcutLabel = shortcutKeys.join(isMac ? '' : ' ')

  const searchItems = useMemo<AsideSearchItem[]>(() => {
    const allowedAction = (path: string): boolean =>
      path === '?time=true' ? can.editDeliveryTime : path === '?goals=true' ? can.editGoals : true
    return (modules ?? []).flatMap((module: any, index: number) => {
      const subModules: any[] = module?.subModules ?? []
      if (subModules.length === 0) {
        const path = String(module?.mPath ?? '')
        if (path === '' || !allowedAction(path)) return []
        return [{ id: `m-${String(module?.mId ?? index)}`, label: String(module?.mName ?? ''), path, icon: module?.mIcon }]
      }
      return subModules
        .filter(item => String(item?.smPath ?? '') !== '' && allowedAction(String(item.smPath)))
        .map((item, subIndex) => ({
          id: `s-${String(module?.mId ?? index)}-${String(item?.smId ?? subIndex)}`,
          label: String(item?.smName ?? ''),
          parent: String(module?.mName ?? ''),
          path: String(item.smPath),
          icon: item?.smIcon ?? module?.mIcon
        }))
    })
  }, [modules, can.editDeliveryTime, can.editGoals])

  // ---------- Barra de accesos fijos (escritorio) ----------
  const showRail = !isMobile
  const startsWith = (prefix: string): boolean =>
    String(pathname) === prefix || String(pathname).startsWith(`${prefix}/`)
  const railItems: AppRailItem[] = [
    ...(can.viewDashboard
      ? [{ id: 'home', label: 'Inicio', icon: 'home', href: '/dashboard', active: startsWith('/dashboard') }]
      : []),
    ...(can.createSale
      ? [{ id: 'sale', label: 'Crear venta', icon: 'IconPlus', onClick: () => setSalesOpen(true), active: salesOpen === true }]
      : []),
    ...(can.viewOrders
      ? [{ id: 'orders', label: 'Pedidos', icon: 'IconTicket', href: '/orders', active: startsWith('/orders') }]
      : []),
    { id: 'search', label: 'Buscar', icon: 'IconSearch', onClick: () => setSearchOpen(true), shortcut: shortcutLabel, active: searchOpen },
    ...(can.viewSettings
      ? [{
          id: 'settings',
          label: 'Configuración',
          icon: 'IconConfig',
          href: settingsHref ?? '/configuration',
          active: startsWith(settingsHref ?? '/configuration')
        }]
      : [])
  ]

  const handleSearchSelect = (item: AsideSearchItem): void => {
    if (item.path.startsWith('?')) {
      handleClickAction(item.path)
      return
    }
    router.push(`/${item.path.replace(/^\/+/, '')}`)
    if (isMobile) closeMobile()
  }

  const handleClickAction = (path: string): void => {
    const action: Record<string, () => void> = {
      '?time=true': can.editDeliveryTime ? handleOpenDeliveryTime : () => {},
      '?goals=true': can.editGoals ? handleOpenGoal : () => {}
    }

    if ((path === '?time=true' && can.editDeliveryTime) || (path === '?goals=true' && can.editGoals)) {
      action[path]?.()
      if (isMobile) closeMobile()
    }
  }

  /** Menu paths may carry a query (`products/products?all=true`); the pathname never does. */
  const isCurrent = (path?: string | null): boolean => {
    if (!path || String(path).startsWith('?')) return false
    const [entryPath, entryQuery = ''] = String(path).split('?')
    if (`/${entryPath.replace(/^\/+/, '')}` !== pathname) return false
    if (!entryQuery) return true
    // Entries sharing a pathname (management?tab=roles|employees) also match their query.
    const current = new URLSearchParams(search)
    const expected = new URLSearchParams(entryQuery)
    const keys = Array.from(new Set(entryQuery.split('&').map(pair => decodeURIComponent(pair.split('=')[0] ?? '')).filter(Boolean)))
    return keys.every(key => current.get(key) === expected.get(key))
  }

  /**
   * The active submodule of a group: exact match (path + query) first; when the
   * URL has no query (default tab), the first entry sharing the pathname.
   */
  const activeSubPath = (items: Array<{ smPath?: string | null }>): string | null => {
    const paths = items.map(item => String(item?.smPath ?? '')).filter(path => path && !path.startsWith('?'))
    const exact = paths.find(path => isCurrent(path))
    if (exact) return exact
    return paths.find(path => `/${path.split('?')[0].replace(/^\/+/, '')}` === pathname && !search) ?? null
  }

  const isDashboardRoute = (currentPathname: DashboardPath | string): boolean => {
    return currentPathname.startsWith('/dashboard')
  }

  const hidden = isDashboardRoute(pathname)

  const asideContent = (
    <>
      {mobileOpen && (
        <div className={styles.mobileBackdrop} aria-hidden='true' onClick={closeMobile} />
      )}
      <div
        ref={drawerRef}
        className={clsx(styles.containerAside, {
          [styles.mobileDrawer]: isMobile,
          [styles.mobileOpen]: mobileOpen,
          [styles.rail]: panelCollapsed,
          [styles.withRail]: showRail,
          [styles.panelHidden]: showRail && panelCollapsed
        })}
        role={isMobile ? 'dialog' : undefined}
        aria-label={isMobile ? 'Menú de navegación' : undefined}
        aria-hidden={isMobile && !mobileOpen ? true : undefined}
        onKeyDown={event => {
          if (!mobileOpen || searchOpen || event.defaultPrevented || !drawerRef.current?.contains(event.target as Node)) return
          if (event.key === 'Escape') {
            event.stopPropagation()
            closeMobile()
          }
          if (event.key === 'Tab') {
            const items = Array.from(drawerRef.current.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex]'))
              .filter(item => item.tabIndex >= 0 && !item.matches(':disabled') && !item.closest('[inert], [aria-hidden="true"]') && item.getClientRects().length > 0 && getComputedStyle(item).visibility !== 'hidden')
            const first = items[0]
            const last = items[items.length - 1]
            if (event.shiftKey && document.activeElement === first && last != null) {
              event.preventDefault()
              last.focus()
            } else if (!event.shiftKey && document.activeElement === last && first != null) {
              event.preventDefault()
              first.focus()
            }
          }
        }}
      >
        {showRail && (
          <AppRail
            items={railItems}
            collapsed={panelCollapsed}
            onTogglePanel={() => handleCollapsedMenu()}
            connected={connected}
            footer={user != null
              ? (
                <UserMenu
                  user={user}
                  compact
                  settingsHref={can.viewSettings ? settingsHref : null}
                  profileHref={profileHref}
                  onLogout={onLogout}
                  accountGroups={accountGroups}
                  onSelectAccount={onSelectAccount}
                  onAddAccount={onAddAccount}
                />
                )
              : null}
          />
        )}

        <Column className={styles['sidebar-header-container']}>
          <div
            className={styles.sidebarBody}
          >
            <div className={styles.top}>
              <div className={clsx(styles['sidebar-header'], { [styles.headerCollapsed]: panelCollapsed })}>
                {!panelCollapsed && hasStore && (
                  <Link
                    href={`/dashboard/${String(storeName).replace(/ /g, '-')}/${String(dataStore.idStore)}`}
                    className={styles.storeIdentity}
                    aria-label={`Ir al perfil de ${String(storeName)}`}
                    title={String(storeName)}
                    onClick={() => { if (isMobile) closeMobile() }}
                  >
                    <StoreAvatar name={String(storeName)} src={storeLogoUrl} />
                    <span className={styles.storeIdentityText}>
                      <span className={styles.storeEyebrow}>Comercio</span>
                      <span className={styles['sidebar-header-text']}>{storeName}</span>
                    </span>
                  </Link>
                )}
                <button
                  type='button'
                  className={clsx(styles['sidebar-header-button'], styles.searchButton)}
                  aria-label={`Buscar en el menú (${shortcutLabel})`}
                  aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
                  onClick={() => setSearchOpen(true)}
                  onMouseEnter={placeTip}
                  onFocus={placeTip}
                >
                  <Icon
                    color={getGlobalStyle('--color-icons-gray')}
                    icon='IconSearch'
                    size={19}
                  />
                  <span className={styles.shortcutTip} style={tipStyle} aria-hidden='true'>
                    Buscar
                    <span className={styles.shortcutKeys}>
                      {shortcutKeys.map(key => <kbd key={key}>{key}</kbd>)}
                    </span>
                  </span>
                </button>
                {isMobile
                  ? (
                  <button ref={closeRef} type='button' className={styles['sidebar-header-button']} aria-label='Cerrar menú' onClick={closeMobile}>
                    <svg aria-hidden='true' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round'>
                      <path d='m6 6 12 12M18 6 6 18' />
                    </svg>
                  </button>
                    )
                  : (
                  <button
                    type='button'
                    className={styles['sidebar-header-button']}
                    aria-label={panelCollapsed ? 'Expandir menú' : 'Contraer menú'}
                    aria-expanded={!panelCollapsed}
                    title={panelCollapsed ? 'Expandir menú' : 'Contraer menú'}
                    onClick={handleCollapsedMenu}
                  >
                    <Icon color={getGlobalStyle('--color-icons-gray')} icon='IconAside' size={21} />
                  </button>
                    )}
              </div>

              {isElectron && <NavigationButtons />}

              <AsideSearch
                open={searchOpen}
                items={searchItems}
                onClose={() => setSearchOpen(false)}
                onSelect={handleSearchSelect}
                shortcutLabel={shortcutLabel}
              />

              <Portal>
                <div
                  id={quickId}
                  ref={quickRef}
                  aria-hidden={!quickOpen}
                  role='menu'
                  aria-labelledby={`${quickId}-title`}
                  style={quickPos != null ? { position: 'fixed', top: quickPos.top, left: quickPos.left } : undefined}
                  className={clsx(styles.quick_options, {
                    [styles.visible]: quickOpen,
                    [styles.hidden]: !quickOpen,
                    [styles['quick_options--colapsed']]: panelCollapsed
                  })}
                >
                  <p className={styles.quick_title} id={`${quickId}-title`}>Crear nuevo</p>
                  {[
                    {
                      show: !hidden && Boolean(can.createProduct),
                      icon: 'IconBox',
                      label: 'Nuevo producto',
                      hint: 'Agrégalo a tu catálogo',
                      onClick: () => { handleOpenCreateProduct() }
                    },
                    {
                      show: !hidden && Boolean(can.createCategory),
                      icon: 'IconCategorie',
                      label: 'Nueva categoría',
                      hint: 'Agrupa tus productos',
                      onClick: () => {
                        setShowComponentModal(4)
                        handleClick(4)
                        setShow(false)
                      }
                    },
                    {
                      show: Boolean(can.createSale),
                      icon: 'IconTicket',
                      label: 'Nueva venta',
                      hint: 'Abre el punto de venta',
                      onClick: () => { setSalesOpen((prevState: boolean) => !prevState) }
                    }
                  ].filter(item => item.show).map(item => (
                    <button
                      key={item.label}
                      type='button'
                      role='menuitem'
                      tabIndex={quickOpen ? 0 : -1}
                      className={styles.quick_item}
                      onClick={item.onClick}
                    >
                      <span className={styles.quick_icon} aria-hidden='true'>
                        <Icon icon={item.icon} size={18} color='var(--color-icons-primary)' style={{ cursor: 'inherit' }} />
                      </span>
                      <span className={styles.quick_text}>
                        <span className={styles.quick_label}>{item.label}</span>
                        <span className={styles.quick_hint}>{item.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </Portal>

              {uState === '1' && !panelCollapsed && (
                <Column>
                  <Text size='sm' align='center'>
                    En pausa programada
                  </Text>
                </Column>
              )}

              {!isMobile && !panelCollapsed && hasQuickActions && (
                <div ref={triggerRef}>
                  <Button
                    onClick={() => setShow(previous => !previous)}
                    className={styles.button_global_create}
                  >
                    Agregar nuevo
                  </Button>
                </div>
              )}
            </div>

            <div className={styles['sidebar-header-router']} onClickCapture={event => {
              if (!isMobile || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              if (event.target instanceof Element && event.target.closest('a[href]')) closeMobile()
            }}>
              {isEditingModules && !panelCollapsed && (
                <p className={styles.editHint}>
                  <Icon icon='IconDragHandle' size={14} />
                  Arrastra desde el asa para reordenar
                </p>
              )}
              <DragDropContext onDragEnd={onDragEnd}>
                <Droppable
                  droppableId='modules'
                  direction='vertical'
                  isDropDisabled={false}
                  isCombineEnabled={false}
                  ignoreContainerClipping={false}
                >
                  {(provided: any, dropSnapshot: any) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className={clsx(styles.modulesContainer, {
                        [styles.modulesEditing]: isEditingModules && !panelCollapsed,
                        [styles.modulesDraggingOver]: Boolean(dropSnapshot?.isDraggingOver)
                      })}
                    >
                      {modulesArray.map((module, index) => {
                        const subModules = module?.subModules ?? []
                        const existSubModules = subModules.length > 0
                        const action = module?.mPath?.startsWith('?')
                        const mPath = action === true ? '' : (module?.mPath as string)
                        const isActive = !action && isCurrent(mPath)
                        const activeChildPath = activeSubPath(subModules)
                        const hasActiveChild = activeChildPath !== null
                        const draggableId = String(module?.mId ?? `module-${index}`)

                        return (
                          <Draggable
                            key={draggableId}
                            draggableId={draggableId}
                            index={index}
                            isDragDisabled={!isEditingModules || panelCollapsed}
                          >
                            {(dragProvided: any, dragSnapshot: any) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                className={clsx(styles.containerOption, {
                                  [styles.editing]: isEditingModules && !panelCollapsed,
                                  [styles.dragging]: Boolean(dragSnapshot?.isDragging),
                                  [styles.optionActive]: isActive || hasActiveChild
                                })}
                                style={{
                                  // No sobrescribir transform/position que requiere el drag and drop.
                                  ...dragProvided.draggableProps.style
                                }}
                              >
                                {/* Asa de arrastre: siempre montada (la exige react-beautiful-dnd), visible solo al editar. */}
                                <span
                                  {...dragProvided.dragHandleProps}
                                  className={styles.dragHandle}
                                  aria-label={`Mover ${String(module?.mName ?? '')}`}
                                  aria-hidden={!isEditingModules}
                                  tabIndex={isEditingModules ? 0 : -1}
                                  title={isEditingModules ? 'Arrastra para mover' : undefined}
                                >
                                  <Icon icon='IconDragHandle' size={16} />
                                </span>

                                <div className={styles.optionBody}>
                                {!existSubModules && (
                                  <CustomLinkAside
                                    onClick={() => handleClickAction(module.mPath as string)}
                                    mPath={mPath}
                                    isActive={isActive}
                                    action={action}
                                    mIcon={module?.mIcon}
                                    mName={module?.mName}
                                    collapsed={panelCollapsed}
                                    motion={!isEditingModules}
                                  />
                                )}

                                {/* Colapsado: los submódulos se muestran como iconos para no perder accesos. */}
                                {existSubModules && panelCollapsed && (
                                  <div className={styles.collapsedGroup} role='group' aria-label={module?.mName}>
                                    {subModules.map((item: any, subIndex: number) => {
                                      const subPath = String(item?.smPath ?? '')
                                      const subAction = subPath.startsWith('?')
                                      return (
                                        <CustomLinkAside
                                          key={item?.smId ?? `${draggableId}-collapsed-${subIndex}`}
                                          mPath={subAction ? '' : subPath}
                                          action={subAction}
                                          onClick={subAction ? () => handleClickAction(subPath) : undefined}
                                          mIcon={item?.smIcon}
                                          mName={item?.smName}
                                          isActive={subPath === activeChildPath}
                                          collapsed
                                          motion={!isEditingModules}
                                        />
                                      )
                                    })}
                                  </div>
                                )}

                                <div>
                                  {existSubModules && !panelCollapsed && (
                                    <Options
                                      size={10}
                                      active={draggableId === active || (active === false && hasActiveChild && closedActiveGroup !== draggableId)}
                                      handleClick={() => {
                                        if (active === false && hasActiveChild && closedActiveGroup !== draggableId) {
                                          setClosedActiveGroup(draggableId)
                                        } else {
                                          setClosedActiveGroup(hasActiveChild && active === draggableId ? draggableId : null)
                                          handleMenu(draggableId)
                                        }
                                      }}
                                      index={index}
                                      icon={module?.mIcon && module.mIcon in Icons ? module.mIcon : 'IconTicket'}
                                      label={module.mName}
                                      className={styles.navGroup}
                                      hasActiveChild={hasActiveChild}
                                    >
                                      {subModules.map((item: any, subIndex: number) => (
                                        <div
                                          key={item?.smId ?? `${draggableId}-sub-${subIndex}`}
                                          className={styles.submodule}
                                        >
                                          {/* Submodules may also be panel actions (`?time=true`). */}
                                          <CustomLinkAside
                                            mPath={String(item?.smPath ?? '').startsWith('?') ? '' : item?.smPath}
                                            action={String(item?.smPath ?? '').startsWith('?')}
                                            onClick={String(item?.smPath ?? '').startsWith('?') ? () => handleClickAction(String(item.smPath)) : undefined}
                                            mIcon={item?.smIcon}
                                            mName={item?.smName}
                                            isActive={String(item?.smPath ?? '') === activeChildPath}
                                            motion={!isEditingModules}
                                          />
                                        </div>
                                      ))}
                                    </Options>
                                  )}
                                </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        )
                      })}

                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>

              {!panelCollapsed && !isEditingModules && (
                <AsideRecents entries={navEntries} pathname={String(pathname)} scope={String(dataStore?.idStore ?? 'default')} collapsible={isMobile} />
              )}

            </div>
          </div>

          <div className={styles.footerMeta}>
            {can.editModules && !panelCollapsed && (
              <div className={styles.editToggle}>
                <ToggleSwitch
                  size='small'
                  checked={isEditingModules}
                  id={`edit_modules_${quickId}`}
                  label='Editar menú'
                  onChange={setIsEditingModules}
                  successColor='green'
                />
              </div>
            )}
            <div className={styles.status}>
              <Pulse active={connected} />
            </div>
            {!panelCollapsed && (
              <details className={styles['sidebar-footer']}>
                <summary>Versión {version}</summary>
                <span>UI {packageJson.version} · Lógica {logicalVersion}</span>
              </details>
            )}
          </div>

          {user != null && !showRail && mobileOpen && (
            <UserMenu
              user={user}
              compact={panelCollapsed}
              settingsHref={can.viewSettings ? settingsHref : null}
              profileHref={profileHref}
              onLogout={onLogout}
              accountGroups={accountGroups}
              onSelectAccount={onSelectAccount}
              onAddAccount={onAddAccount}
            />
          )}
        </Column>
      </div>
    </>
  )

  return isMobile
    ? portalReady ? createPortal(asideContent, document.body) : null
    : asideContent
}

export interface AsideActions {
  createProduct: boolean
  createCategory: boolean
  createSale: boolean
  editModules: boolean
  /** "?time=true" entry (store delivery time). */
  editDeliveryTime: boolean
  /** "?goals=true" entry (daily goals). */
  editGoals: boolean
  /** "Inicio" shortcut in the rail. */
  viewDashboard: boolean
  /** "Pedidos" shortcut in the rail. */
  viewOrders: boolean
  /** "Configuración" in the rail and the account menu. */
  viewSettings: boolean
}

const ALL_ACTIONS: AsideActions = {
  createProduct: true,
  createCategory: true,
  createSale: true,
  editModules: true,
  editDeliveryTime: true,
  editGoals: true,
  viewDashboard: true,
  viewOrders: true,
  viewSettings: true
}

export const Aside = memo(MemoAside)
export type { AsideUser, UserMenuAccountGroup, UserMenuAccountOption } from './UserMenu'
