'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import clsx from 'clsx'

import { Icon } from '../../atoms'
import { getGlobalStyle } from '../../../utils'
import { AsideBadgeView, badgeDescription, type AsideBadge } from './AsideBadge'
import styles from './AppRail.module.css'

export interface AppRailItem {
  id: string
  label: string
  icon: string
  /** Destino; si no hay, se usa `onClick`. */
  href?: string
  onClick?: () => void
  active?: boolean
  /** Atajo a mostrar en el tooltip (p. ej. "⌘K"). */
  shortcut?: string
  /** Contador sobre el icono (p. ej. pedidos nuevos). */
  badge?: AsideBadge
}

interface AppRailProps {
  items: AppRailItem[]
  /** Menú colapsado: muestra el botón para volver a abrir el panel. */
  collapsed: boolean
  /** Resumen, sobre "Expandir menú", de los badges que el panel oculto no deja ver. */
  collapsedBadge?: AsideBadge
  onTogglePanel: () => void
  connected: boolean
  /** Contenido inferior (avatar / menú de cuenta). */
  footer?: React.ReactNode
  /** App de escritorio: muestra el botón de apagado. La confirmación es de quien lo recibe. */
  onQuit?: () => void
}

interface TipState { label: string, shortcut?: string, detail?: string, top: number, left: number }

/**
 * Barra de accesos fijos a la izquierda del menú (estilo ChatGPT):
 * iconos con tooltip, estado de conexión y la cuenta abajo.
 */
export const AppRail: React.FC<AppRailProps> = ({
  items,
  collapsed,
  collapsedBadge,
  onTogglePanel,
  connected,
  footer,
  onQuit
}) => {
  const [tip, setTip] = useState<TipState | null>(null)

  const showTip = (label: string, shortcut?: string, detail?: string) => (event: React.SyntheticEvent<HTMLElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect()
    setTip({ label, shortcut, detail, top: rect.top + rect.height / 2, left: rect.right + 10 })
  }
  const hideTip = (): void => setTip(null)

  // El botón "Expandir" desaparece al abrir el panel: su tooltip no recibiría mouseleave.
  useEffect(() => { setTip(null) }, [collapsed])

  const expandDetail = badgeDescription(collapsedBadge)

  const renderItem = (item: AppRailItem): React.ReactElement => {
    const detail = badgeDescription(item.badge)
    const content = (
      <>
        <Icon
          icon={item.icon}
          size={20}
          color={getGlobalStyle(item.active === true ? '--color-primary-red' : '--color-icons-gray')}
        />
        {item.badge != null && detail !== '' && <AsideBadgeView badge={item.badge} placement='corner' />}
      </>
    )
    const name = item.shortcut != null ? `${item.label} (${item.shortcut})` : item.label
    const common = {
      className: clsx(styles.item, item.active === true && styles.active),
      'aria-label': detail !== '' ? `${name}, ${detail}` : name,
      onMouseEnter: showTip(item.label, item.shortcut, detail),
      onFocus: showTip(item.label, item.shortcut, detail),
      onMouseLeave: hideTip,
      onBlur: hideTip
    }
    return item.href != null
      ? (
        <Link
          key={item.id}
          href={item.href}
          aria-current={item.active === true ? 'page' : undefined}
          onClick={() => { hideTip(); item.onClick?.() }}
          {...common}
        >
          {content}
        </Link>
        )
      : (
        <button key={item.id} type='button' onClick={() => { hideTip(); item.onClick?.() }} {...common}>
          {content}
        </button>
        )
  }

  return (
    <nav className={styles.rail} aria-label='Accesos rápidos'>
      <div className={styles.group}>
        {collapsed && (
          <>
            <button
              type='button'
              className={styles.item}
              aria-label={expandDetail !== '' ? `Expandir menú, ${expandDetail}` : 'Expandir menú'}
              aria-expanded={false}
              onClick={() => { hideTip(); onTogglePanel() }}
              onMouseEnter={showTip('Expandir menú', undefined, expandDetail)}
              onFocus={showTip('Expandir menú', undefined, expandDetail)}
              onMouseLeave={hideTip}
              onBlur={hideTip}
            >
              <Icon icon={collapsed ? 'IconSidebar' : 'IconAside'} size={25} color={getGlobalStyle('--color-icons-gray')} />
              {collapsedBadge != null && expandDetail !== '' && <AsideBadgeView badge={collapsedBadge} placement='corner' />}
            </button>
            <span className={styles.separator} role='separator' />
          </>
        )}
        {items.map(renderItem)}
      </div>

      <div className={styles.bottom}>
        <span
          className={clsx(styles.status, connected ? styles.online : styles.offline)}
          role='status'
          aria-label={connected ? 'Conectado' : 'Sin conexión'}
          onMouseEnter={showTip(connected ? 'Conectado' : 'Sin conexión')}
          onMouseLeave={hideTip}
        />
        {onQuit != null && (
          <button
            type='button'
            className={clsx(styles.item, styles.quit)}
            aria-label='Salir de la aplicación'
            onClick={() => { hideTip(); onQuit() }}
            onMouseEnter={showTip('Salir de la aplicación')}
            onFocus={showTip('Salir de la aplicación')}
            onMouseLeave={hideTip}
            onBlur={hideTip}
          >
            <Icon icon='IconPower' size={22} color={getGlobalStyle('--color-icons-gray')} />
          </button>
        )}
        {footer}
      </div>

      {tip != null && (
        <span className={styles.tooltip} style={{ top: tip.top, left: tip.left }} aria-hidden='true'>
          {tip.label}
          {tip.detail != null && tip.detail !== '' && <span className={styles.tipDetail}>{tip.detail}</span>}
          {tip.shortcut != null && <kbd className={styles.kbd}>{tip.shortcut}</kbd>}
        </span>
      )}
    </nav>
  )
}
