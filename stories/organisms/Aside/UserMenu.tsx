'use client'

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import clsx from 'clsx'

import { Icon, Text } from '../../atoms'
import { LogoutConfirmDialog } from './LogoutConfirmDialog'
import styles from './UserMenu.module.css'

export interface AsideUser {
  name?: string | null
  lastName?: string | null
  username?: string | null
  email?: string | null
  avatar?: string | null
  /** Rol o descripción corta (p. ej. "Propietario"). */
  role?: string | { name?: string | null } | null
}

export interface UserMenuAccountOption {
  /** Identificador opaco que se devuelve en `onSelectAccount`. */
  value: string
  label: string
  hint?: string
  /** 'action' se pinta con icono de enlace en lugar de avatar. */
  kind?: 'store' | 'account' | 'action'
  selected?: boolean
}

export interface UserMenuAccountGroup {
  label: string
  options: UserMenuAccountOption[]
}

export interface UserMenuProps {
  user: AsideUser
  /** Solo muestra el círculo (menú colapsado). */
  compact?: boolean
  /** `null` hides "Configuración" (the role has nothing to configure). */
  settingsHref?: string | null
  profileHref?: string
  onLogout?: () => void | Promise<void>
  /** Comercios/cuentas para el submenú lateral (estilo "cambiar de cuenta"). */
  accountGroups?: UserMenuAccountGroup[]
  onSelectAccount?: (value: string) => void
  /** Acción "Agregar comercio" al final del submenú. */
  onAddAccount?: () => void
  addAccountLabel?: string
  /** Texto secundario bajo "Agregar comercio". */
  addAccountHint?: string
  /** Nombre de la app para el modal de cierre de sesión. */
  appName?: string
  logoutDescription?: string
  /** Muestra «Cerrar sesión» junto al nombre, sin abrir el menú (cajón móvil). No aplica en `compact`. */
  logoutShortcut?: boolean
}

export const getDisplayName = (user: AsideUser): string => {
  const full = [user.name, user.lastName].filter(Boolean).join(' ').trim()
  // Si el valor es un correo se usa solo la parte local; el correo completo se muestra aparte.
  const candidates = [full, user.username, user.email]
  const found = candidates.find((value): value is string => typeof value === 'string' && value !== '')
  return found != null ? found.split('@')[0] : 'Mi cuenta'
}

export const getInitials = (value: string): string => {
  const letters = value
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0))
  const initials = letters.join('').toUpperCase()
  return initials !== '' ? initials : '?'
}

/** Tono estable por comercio para que cada avatar conserve su color. */
const hueOf = (seed: string): number =>
  Array.from(seed).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 360, 7)

type HueStyle = React.CSSProperties & { '--avatar-hue': number }
const avatarHueStyle = (seed: string): HueStyle => ({ '--avatar-hue': hueOf(seed) })

const SvgChevronRight = (): React.ReactElement => (
  <svg aria-hidden='true' className={styles.chevron} fill='none' height='16' viewBox='0 0 24 24' width='16'>
    <path d='M9 6l6 6-6 6' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' />
  </svg>
)
const SvgCheck = (): React.ReactElement => (
  <svg aria-hidden='true' className={styles.check} fill='none' height='16' viewBox='0 0 24 24' width='16'>
    <path d='M5 12.5l4.5 4.5L19 7.5' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2.4' />
  </svg>
)
const SvgPlus = (): React.ReactElement => (
  <svg aria-hidden='true' fill='none' height='18' viewBox='0 0 24 24' width='18'>
    <path d='M12 5v14M5 12h14' stroke='currentColor' strokeLinecap='round' strokeWidth='2' />
  </svg>
)
const SvgLink = (): React.ReactElement => (
  <svg aria-hidden='true' fill='none' height='16' viewBox='0 0 24 24' width='16'>
    <path d='M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1 1M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1-1' stroke='currentColor' strokeLinecap='round' strokeWidth='2' />
  </svg>
)

const BUSINESS_TITLE = (process.env.NEXT_PUBLIC_BUSINESS_TITLE ?? '').trim()
const DEFAULT_APP_NAME = BUSINESS_TITLE !== '' ? BUSINESS_TITLE : 'Venty'

interface FixedPosition { left: number, top?: number, bottom?: number }

/** Separación mínima entre un menú flotante y el borde de la pantalla. */
const VIEWPORT_MARGIN = 8

/**
 * Acceso a la cuenta en el pie del Aside (estilo ChatGPT):
 * círculo con iniciales + nombre → menú con perfil, configuración y cierre de sesión;
 * la fila del usuario abre un submenú lateral para cambiar o agregar comercio, y
 * cerrar sesión pide confirmación en un modal.
 */
export const UserMenu: React.FC<UserMenuProps> = ({
  user,
  compact = false,
  settingsHref = '/configuration',
  profileHref,
  onLogout,
  accountGroups,
  onSelectAccount,
  onAddAccount,
  addAccountLabel = 'Agregar comercio',
  addAccountHint = 'Vincula otra cuenta con su comercio',
  appName = DEFAULT_APP_NAME,
  logoutDescription = 'Tendrás que volver a iniciar sesión para acceder a tu comercio.',
  logoutShortcut = false
}) => {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<FixedPosition | null>(null)
  const [accountsOpen, setAccountsOpen] = useState(false)
  const [accountsPosition, setAccountsPosition] = useState<FixedPosition | null>(null)
  const [confirmLogout, setConfirmLogout] = useState(false)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const accountsRowRef = useRef<HTMLButtonElement>(null)
  const accountsRef = useRef<HTMLDivElement>(null)

  const menuId = useId()
  const accountsId = useId()

  const displayName = getDisplayName(user)
  const initials = getInitials(displayName)
  const roleName = typeof user.role === 'string' ? user.role : user.role?.name
  const subtitle = roleName ?? user.email ?? ''
  const hasEmail = user.email != null && user.email !== ''
  const hasAccounts = (accountGroups?.length ?? 0) > 0 || onAddAccount != null
  const currentAccount = accountGroups
    ?.flatMap(group => group.options)
    .find(option => option.selected === true)

  const closeAll = useCallback((focusTrigger = false) => {
    setAccountsOpen(false)
    setOpen(false)
    if (focusTrigger) triggerRef.current?.focus()
  }, [])

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect == null) return
    setPosition(compact
      ? { left: rect.right + 8, bottom: window.innerHeight - rect.bottom }
      : { left: rect.left, bottom: window.innerHeight - rect.top + 8 })
  }, [compact])

  useLayoutEffect(() => {
    if (open) updatePosition()
  }, [open, updatePosition])

  // Submenú: a la derecha del menú, alineado con la fila del usuario y dentro de la pantalla.
  useLayoutEffect(() => {
    if (!accountsOpen) return
    const row = accountsRowRef.current?.getBoundingClientRect()
    const menu = menuRef.current?.getBoundingClientRect()
    if (row == null || menu == null) return
    const height = accountsRef.current?.offsetHeight ?? 0
    const width = accountsRef.current?.offsetWidth ?? 0
    const top = Math.max(VIEWPORT_MARGIN, Math.min(row.top - 6, window.innerHeight - height - VIEWPORT_MARGIN))
    // En pantallas angostas no cabe a la derecha del menú: se pega al borde en vez de salirse.
    const left = Math.max(VIEWPORT_MARGIN, Math.min(menu.right + VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN))
    setAccountsPosition({ left, top })
  }, [accountsOpen, accountGroups])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) === true) return
      if (accountsRef.current?.contains(target) === true) return
      if (triggerRef.current?.contains(target) === true) return
      closeAll()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      if (accountsOpen) {
        setAccountsOpen(false)
        accountsRowRef.current?.focus()
        return
      }
      closeAll(true)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', updatePosition)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, accountsOpen, closeAll, updatePosition])

  // Foco inicial en el primer elemento del menú al abrirlo.
  useEffect(() => {
    if (open && position != null) {
      menuRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    }
  }, [open, position])

  const openAccounts = (focusFirst = false): void => {
    setAccountsOpen(true)
    if (focusFirst) {
      requestAnimationFrame(() => {
        accountsRef.current?.querySelector<HTMLElement>('[role="menuitemradio"], button')?.focus()
      })
    }
  }

  const selectAccount = (option: UserMenuAccountOption): void => {
    closeAll()
    if (option.selected === true) return
    onSelectAccount?.(option.value)
  }

  const renderAvatar = (size: 'md' | 'lg' = 'md'): React.ReactElement => (
    <span className={clsx(styles.avatar, size === 'lg' && styles.avatarLg)} aria-hidden='true'>
      {user.avatar != null && user.avatar !== ''
        ? <img src={user.avatar} alt='' className={styles.avatarImg} />
        : initials}
    </span>
  )

  const canPortal = typeof document !== 'undefined'

  const accountsFlyout = open && accountsOpen && canPortal
    ? createPortal(
      <div
        ref={accountsRef}
        id={accountsId}
        role='menu'
        aria-label='Cambiar de comercio'
        className={clsx(styles.menu, styles.flyout)}
        style={accountsPosition != null
          ? { left: accountsPosition.left, top: accountsPosition.top }
          : { visibility: 'hidden' }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft') {
            event.preventDefault()
            setAccountsOpen(false)
            accountsRowRef.current?.focus()
          }
        }}
      >
        {hasEmail && (
          <div className={styles.flyoutEmail}>
            <Icon icon='IconUser' size={16} />
            <Text customSize='0.8125rem' color='gray-dark' truncate>{user.email}</Text>
          </div>
        )}

        {accountGroups?.map((group, groupIndex) => {
          const options = group.options.filter(option => option.kind !== 'action')
          const actions = group.options.filter(option => option.kind === 'action')
          return (
            <div key={group.label} role='group' aria-label={group.label}>
              {groupIndex > 0 && <div className={styles.separator} role='separator' />}
              {(groupIndex > 0 && options.length > 0) && (
                <Text as='p' className={styles.groupLabel} customSize='0.6875rem' color='gray-dark' truncate>
                  {group.label}
                </Text>
              )}
              {options.map(option => (
                <button
                  key={option.value}
                  type='button'
                  role='menuitemradio'
                  aria-checked={option.selected === true}
                  className={clsx(styles.item, option.selected === true && styles.itemSelected)}
                  onClick={() => selectAccount(option)}
                >
                  <span
                    aria-hidden='true'
                    className={clsx(styles.avatar, styles.avatarSm)}
                    style={avatarHueStyle(option.value)}
                  >
                    {getInitials(option.label)}
                  </span>
                  <span className={styles.identity}>
                    <Text customSize='0.875rem' weight={option.selected === true ? 600 : 400} truncate>{option.label}</Text>
                    {option.hint != null && (
                      <Text customSize='0.6875rem' color='gray-dark' truncate>{option.hint}</Text>
                    )}
                  </span>
                  {option.selected === true && <SvgCheck />}
                </button>
              ))}
              {actions.map(option => (
                <button
                  key={option.value}
                  type='button'
                  role='menuitem'
                  className={styles.item}
                  onClick={() => selectAccount(option)}
                >
                  <span className={styles.itemIcon}><SvgLink /></span>
                  <Text customSize='0.875rem'>{option.label}</Text>
                </button>
              ))}
            </div>
          )
        })}

        {onAddAccount != null && (
          <>
            <div className={styles.separator} role='separator' />
            <button
              type='button'
              role='menuitem'
              className={styles.item}
              onClick={() => {
                closeAll()
                onAddAccount()
              }}
            >
              <span className={styles.itemIcon}><SvgPlus /></span>
              <span className={styles.identity}>
                <Text customSize='0.875rem'>{addAccountLabel}</Text>
                {addAccountHint !== '' && (
                  <Text customSize='0.6875rem' color='gray-dark' truncate>{addAccountHint}</Text>
                )}
              </span>
            </button>
          </>
        )}
      </div>,
      document.body
    )
    : null

  const menu = open && position != null && canPortal
    ? createPortal(
      <div
        ref={menuRef}
        id={menuId}
        role='menu'
        aria-label='Menú de la cuenta'
        className={clsx(styles.menu, compact && styles.menuSide)}
        style={{ left: position.left, bottom: position.bottom }}
      >
        {hasAccounts
          ? (
            <button
              ref={accountsRowRef}
              type='button'
              role='menuitem'
              aria-haspopup='menu'
              aria-expanded={accountsOpen}
              aria-controls={accountsOpen ? accountsId : undefined}
              className={clsx(styles.item, styles.accountRow, accountsOpen && styles.itemActive)}
              onClick={() => (accountsOpen ? setAccountsOpen(false) : openAccounts())}
              onMouseEnter={() => openAccounts()}
              onKeyDown={event => {
                if (event.key === 'ArrowRight') {
                  event.preventDefault()
                  openAccounts(true)
                }
              }}
            >
              {renderAvatar()}
              <span className={styles.identity}>
                <Text weight={600} customSize='0.875rem' truncate>{displayName}</Text>
                <Text customSize='0.75rem' color='gray-dark' truncate>
                  {currentAccount?.label ?? user.email ?? subtitle}
                </Text>
              </span>
              <SvgChevronRight />
            </button>
            )
          : (
            <div className={styles.menuHeader}>
              {renderAvatar()}
              <div className={styles.identity}>
                <Text weight={600} customSize='0.875rem' truncate>{displayName}</Text>
                {hasEmail && <Text customSize='0.75rem' color='gray-dark' truncate>{user.email}</Text>}
              </div>
            </div>
            )}

        <div className={styles.separator} role='separator' />

        {profileHref != null && (
          <Link
            href={profileHref}
            role='menuitem'
            className={styles.item}
            onClick={() => closeAll()}
            onMouseEnter={() => setAccountsOpen(false)}
          >
            <span className={styles.itemIcon}><Icon icon='IconUser' size={18} /></span>
            <Text customSize='0.875rem'>Perfil</Text>
          </Link>
        )}
        {settingsHref != null && (
          <Link
            href={settingsHref}
            role='menuitem'
            className={styles.item}
            onClick={() => closeAll()}
            onMouseEnter={() => setAccountsOpen(false)}
          >
            <span className={styles.itemIcon}><Icon icon='IconConfig' size={18} /></span>
            <Text customSize='0.875rem'>Configuración</Text>
          </Link>
        )}

        {onLogout != null && (
          <>
            <div className={styles.separator} role='separator' />
            <button
              type='button'
              role='menuitem'
              className={styles.item}
              onMouseEnter={() => setAccountsOpen(false)}
              onClick={() => {
                closeAll()
                setConfirmLogout(true)
              }}
            >
              <span className={styles.itemIcon}><Icon icon='IconLogout' size={18} /></span>
              <Text customSize='0.875rem'>Cerrar sesión</Text>
            </button>
          </>
        )}
      </div>,
      document.body
    )
    : null

  const showLogoutShortcut = logoutShortcut && !compact && onLogout != null

  const logoutDialog = onLogout != null
    ? (
      <LogoutConfirmDialog
        open={confirmLogout}
        appName={appName}
        description={logoutDescription}
        user={{ displayName, email: user.email, avatar: user.avatar, initials }}
        onCancel={() => {
          setConfirmLogout(false)
          triggerRef.current?.focus()
        }}
        onConfirm={async () => {
          try { await onLogout() } finally { setConfirmLogout(false) }
        }}
      />
      )
    : null

  return (
    <div className={clsx(styles.root, compact && styles.compact, showLogoutShortcut && styles.withShortcut)}>
      <button
        ref={triggerRef}
        type='button'
        className={styles.trigger}
        aria-haspopup='menu'
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={compact ? displayName : undefined}
        onClick={() => (open ? closeAll() : setOpen(true))}
      >
        {renderAvatar()}
        {!compact && (
          <span className={styles.identity}>
            <Text weight={600} customSize='0.8125rem' truncate>{displayName}</Text>
            {subtitle !== '' && (
              <Text customSize='0.6875rem' color='gray-dark' truncate>{subtitle}</Text>
            )}
          </span>
        )}
      </button>
      {showLogoutShortcut && (
        <button
          type='button'
          className={styles.logoutShortcut}
          aria-label='Cerrar sesión'
          title='Cerrar sesión'
          onClick={() => {
            closeAll()
            setConfirmLogout(true)
          }}
        >
          <Icon color='currentColor' icon='IconLogout' size={20} />
        </button>
      )}
      {menu}
      {accountsFlyout}
      {logoutDialog}
    </div>
  )
}
