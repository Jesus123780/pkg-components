'use client'

import React, {
  type Dispatch,
  type SetStateAction,
  memo,
  useEffect,
  useId,
  useRef,
  useState
} from 'react'
import {
  Button,
  Column,
  Icon,
  Icons,
  Overline,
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

type DashboardPath =
  | `/dashboard/${string}/${string}` // para /dashboard/[business]/[id]
  | `/dashboard/${string}` // para /dashboard/[business]
  | '/dashboard'

interface MemoAsideProps {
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
  can: canProp
}) => {
  const can: AsideActions = { ...ALL_ACTIONS, ...canProp }
  const hasQuickActions = can.createProduct || can.createCategory || can.createSale
  const [show, setShow] = useState(false)
  const quickId = useId()
  const quickRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const quickOpen = show && !salesOpen && !isMobile && !isCollapsedMenu

  useEffect(() => {
    setShow(false)
  }, [pathname, salesOpen, isMobile, isCollapsedMenu])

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
    if (isCollapsedMenu) setIsEditingModules(false)
  }, [isCollapsedMenu])
  const [active, setActive] = useState<boolean | number>(false)
  const [closedActiveGroup, setClosedActiveGroup] = useState<number | null>(null)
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

  const handleMenu = (index: boolean | number): void => {
    setActive((prev: boolean | number) => {
      return index === prev ? false : index
    })
  }

  const handleClickAction = (path: string): void => {
    const action: Record<string, () => void> = {
      '?time=true': can.editDeliveryTime ? handleOpenDeliveryTime : () => {},
      '?goals=true': can.editGoals ? handleOpenGoal : () => {}
    }

    action[path]?.()
  }

  /** Menu paths may carry a query (`products/products?all=true`); the pathname never does. */
  const isCurrent = (path?: string | null): boolean => {
    if (!path || String(path).startsWith('?')) return false
    const [entryPath, entryQuery = ''] = String(path).split('?')
    if (`/${entryPath}` !== pathname) return false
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
    return paths.find(path => `/${path.split('?')[0]}` === pathname && !search) ?? null
  }

  const isDashboardRoute = (currentPathname: DashboardPath | string): boolean => {
    return currentPathname.startsWith('/dashboard')
  }

  const hidden = isDashboardRoute(pathname)

  return (
    <>
      {isMobile && (
        <Overline
          bgColor={getGlobalStyle('--color-background-overline')}
          onClick={() => setCollapsed?.(!collapsed)}
          show={collapsed}
          zIndex={getGlobalStyle('--z-index-99999')}
        />
      )}

      <div
        className={clsx(styles.containerAside, { [styles.collapsed]: isMobile && collapsed, [styles.rail]: isCollapsedMenu && !isMobile })}
        style={
          isMobile
            ? {
                width: isCollapsedMenu ? '40px' : '80%',
                zIndex: getGlobalStyle('--z-index-99999')
              }
            : {}
        }
      >
        <Column className={styles['sidebar-header-container']}>
          <div
            className={styles.sidebarBody}
          >
            <div className={styles.top}>
              <div className={clsx(styles['sidebar-header'], { [styles.headerCollapsed]: isCollapsedMenu })}>
                <button
                  type='button'
                  className={styles['sidebar-header-button']}
                  aria-label={isCollapsedMenu ? 'Expandir menú' : 'Contraer menú'}
                  aria-expanded={!isCollapsedMenu}
                  title={isCollapsedMenu ? 'Expandir menú' : 'Contraer menú'}
                  onClick={() => handleCollapsedMenu()}
                >
                  <Icon
                    color={getGlobalStyle('--color-icons-gray')}
                    icon='IconAside'
                    size={21}
                  />
                </button>
              </div>

              {isElectron && <NavigationButtons />}

              <Portal>
                <div
                  id={quickId}
                  ref={quickRef}
                  aria-hidden={!quickOpen}
                  className={clsx(styles.quick_options, {
                    [styles.visible]: quickOpen,
                    [styles.hidden]: !quickOpen,
                    [styles['quick_options--colapsed']]: isCollapsedMenu
                  })}
                >
                  {!hidden && can.createProduct && (
                    <Button
                      border='gray'
                      color='black'
                      iconName='IconBox'
                      iconPosition='right'
                      onClick={() => handleOpenCreateProduct()}
                    >
                      Nuevo producto
                    </Button>
                  )}

                  {!hidden && can.createCategory && (
                    <Button
                      border='gray'
                      color='black'
                      iconName='IconCategorie'
                      iconPosition='right'
                      onClick={() => {
                        setShowComponentModal(4)
                        handleClick(4)
                        setShow(false)
                      }}
                    >
                      Categorías
                    </Button>
                  )}

                  {can.createSale && (
                    <Button
                      border='gray'
                      color='black'
                      iconName='IconSales'
                      iconPosition='right'
                      onClick={() => setSalesOpen((prevState: boolean) => !prevState)}
                    >
                      Ventas
                    </Button>
                  )}
                </div>
              </Portal>

              {!isCollapsedMenu && hasStore && (
                <Link href={`/dashboard/${String(storeName).replace(/ /g, '-')}/${String(dataStore.idStore)}`}>
                  <Text
                    as='h2'
                    lineHeight='sm'
                    className={styles['sidebar-header-text']}
                    size='3xl'
                    align='center'
                  >
                    {storeName}
                  </Text>
                </Link>
              )}

              {uState === '1' && (
                <Column>
                  <Text size='sm' align='center'>
                    En pausa programada
                  </Text>
                </Column>
              )}

              {!isCollapsedMenu && hasQuickActions && (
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

            <Column className={styles['sidebar-header-router']}>
              {isEditingModules && !isCollapsedMenu && (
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
                        [styles.modulesEditing]: isEditingModules && !isCollapsedMenu,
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
                            isDragDisabled={!isEditingModules || isCollapsedMenu}
                          >
                            {(dragProvided: any, dragSnapshot: any) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                className={clsx(styles.containerOption, {
                                  [styles.editing]: isEditingModules && !isCollapsedMenu,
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
                                    collapsed={isCollapsedMenu}
                                    motion={!isEditingModules}
                                  />
                                )}

                                {/* Colapsado: los submódulos se muestran como iconos para no perder accesos. */}
                                {existSubModules && isCollapsedMenu && (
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
                                  {existSubModules && !isCollapsedMenu && (
                                    <Options
                                      size={10}
                                      active={index === active || (active === false && hasActiveChild && closedActiveGroup !== index)}
                                      handleClick={() => {
                                        if (active === false && hasActiveChild && closedActiveGroup !== index) {
                                          setClosedActiveGroup(index)
                                        } else {
                                          setClosedActiveGroup(hasActiveChild && active === index ? index : null)
                                          handleMenu(index)
                                        }
                                      }}
                                      index={active}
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

              {can.editModules && !isCollapsedMenu && (
                <div className={styles.editToggle}>
                <ToggleSwitch
                  checked={isEditingModules}
                  id='edit_modules'
                  label={isCollapsedMenu ? '' : 'Editar módulos'}
                  onChange={() => setIsEditingModules((previous) => !previous)}
                  successColor='green'
                />
                </div>
              )}
            </Column>
          </div>

          <Pulse active={connected} />

          {!isCollapsedMenu && (
            <div className={styles['sidebar-footer']}>
              <span>Versión {version} · UI {packageJson.version}</span>
              <span>Lógica {logicalVersion}</span>
            </div>
          )}
        </Column>
      </div>
    </>
  )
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
}

const ALL_ACTIONS: AsideActions = {
  createProduct: true,
  createCategory: true,
  createSale: true,
  editModules: true,
  editDeliveryTime: true,
  editGoals: true
}

export const Aside = memo(MemoAside)
