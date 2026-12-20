'use client'

import Link from 'next/link'
import React from 'react'

import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

export interface BreadcrumbItem {
  /** Visible text of the level. */
  label: string
  /** When present (and not the last item) the level is a link. */
  href?: string | null
}

export interface BreadcrumbsProps {
  /** Trail from the root to the current page; the last item is the current one. */
  items: BreadcrumbItem[]
  /** Big page title; defaults to the label of the last item. */
  title?: string
  /** Icon name (Icon map) of the current module, shown beside the title. */
  icon?: string | null
  /** Href of the "Inicio" level. Pass null to hide it. */
  homeHref?: string | null
  /** Optional one-line summary shown under the title. */
  description?: React.ReactNode
  /** Optional content aligned to the right of the title (actions). */
  actions?: React.ReactNode
  className?: string
}

/**
 * Page header with title and breadcrumb trail.
 * Accessible (`nav` + `ol` + `aria-current`); on small screens only the
 * parent level and the current one are shown.
 */
export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  items,
  title,
  icon,
  homeHref = '/dashboard',
  description,
  actions,
  className
}) => {
  const trail = items.filter(item => item.label.trim() !== '')
  if (trail.length === 0) return null

  const current = trail[trail.length - 1]
  const heading = title ?? current.label
  const lastIndex = trail.length - 1

  return (
    <header className={[styles.header, className].filter(Boolean).join(' ')}>
      {icon != null && icon !== '' && (
        <span className={styles.icon} aria-hidden='true'>
          <Icon icon={icon} size={22} color='var(--color-icons-primary)' style={{ cursor: 'inherit' }} />
        </span>
      )}

      <div className={styles.body}>
        <h1 className={styles.title} title={heading}>{heading}</h1>
        {description != null && description !== '' && <p className={styles.description}>{description}</p>}

        <nav aria-label='Ruta de navegación'>
          <ol className={styles.list}>
            {homeHref != null && (
              <li className={`${styles.item} ${lastIndex > 0 ? styles.collapsible : ''}`}>
                <Link href={homeHref} className={`${styles.link} ${styles.home}`}>
                  <Icon icon='home' size={14} color='var(--color-icons-primary)' style={{ cursor: 'inherit' }} />
                  <span>Inicio</span>
                </Link>
              </li>
            )}
            {trail.map((item, index) => {
              const isCurrent = index === lastIndex
              // On mobile keep only the parent and the current level.
              const collapsible = index < lastIndex - 1
              return (
                <li
                  key={`${item.label}-${index}`}
                  className={`${styles.item} ${collapsible ? styles.collapsible : ''}`}
                >
                  {(homeHref != null || index > 0) && (
                    <span className={styles.separator} aria-hidden='true'>›</span>
                  )}
                  {isCurrent || item.href == null || item.href === ''
                    ? (
                      <span
                        className={isCurrent ? styles.current : styles.text}
                        aria-current={isCurrent ? 'page' : undefined}
                        title={item.label}
                      >
                        {item.label}
                      </span>
                      )
                    : (
                      <Link href={item.href} className={styles.link} title={item.label}>
                        {item.label}
                      </Link>
                      )}
                </li>
              )
            })}
          </ol>
        </nav>
      </div>

      {actions != null && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
