'use client'

import Link from 'next/link'
import React from 'react'

import { getGlobalStyle } from '../../../helpers'
import { Icon } from '../../atoms'
import styles from './styles.module.css'

export interface SettingsHubItem {
  title: string
  description: string
  icon: string
  href: string
  /** Small label, e.g. "Solo propietario". */
  badge?: string
}

export interface SettingsHubGroup {
  id: string
  title: string
  description?: string
  items: SettingsHubItem[]
}

export interface SettingsHubProps {
  /** Page title. Omit it when the layout already shows one (breadcrumb header). */
  title?: string
  description?: string
  groups: SettingsHubGroup[]
}

/** Landing of the settings area: grouped, keyboard-accessible link cards. */
export const SettingsHub: React.FC<SettingsHubProps> = ({ title, description, groups }) => {
  const visibleGroups = groups.filter(group => group.items.length > 0)

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        {title !== undefined && title !== '' && <h1 className={styles.title}>{title}</h1>}
        {description && <p className={styles.subtitle}>{description}</p>}
      </header>

      {visibleGroups.map(group => (
        <section aria-labelledby={`hub-${group.id}`} className={styles.group} key={group.id}>
          <div className={styles.groupHeader}>
            <h2 className={styles.groupTitle} id={`hub-${group.id}`}>{group.title}</h2>
            {group.description && <p className={styles.groupDescription}>{group.description}</p>}
          </div>

          <ul className={styles.grid}>
            {group.items.map(item => (
              <li key={item.href}>
                <Link className={styles.card} href={item.href}>
                  <span aria-hidden='true' className={styles.iconBubble}>
                    <Icon color={getGlobalStyle('--color-icons-primary')} icon={item.icon} size={22} />
                  </span>
                  <span className={styles.cardBody}>
                    <span className={styles.cardTitleRow}>
                      <span className={styles.cardTitle}>{item.title}</span>
                      {item.badge && <span className={styles.badge}>{item.badge}</span>}
                    </span>
                    <span className={styles.cardDescription}>{item.description}</span>
                  </span>
                  <span aria-hidden='true' className={styles.chevron}>›</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
