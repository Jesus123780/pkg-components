'use client'

import React, { useEffect, useId, useMemo, useState } from 'react'
import { CustomLinkAside } from './helpers'
import { resolveBadge, type AsideBadges } from './AsideBadge'
import styles from './AsideRecents.module.css'

export interface AsideNavEntry {
  /** Path without leading slash, as the menu stores it (e.g. `orders`, `products/products?all=true`). */
  path: string
  name: string
  icon?: string
}

interface AsideRecentsProps {
  entries: AsideNavEntry[]
  pathname: string
  /** Store id: recents are kept per store, so switching stores never mixes them. */
  scope?: string
  limit?: number
  /** Heading toggles the list (mobile drawer, where vertical space is scarce). Starts closed. */
  collapsible?: boolean
  badges?: AsideBadges
}

const STORAGE_KEY = 'venty.aside.recents.v1'

const read = (scope: string): string[] => {
  try {
    const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string[]>
    return Array.isArray(all[scope]) ? all[scope] : []
  } catch { return [] }
}
const write = (scope: string, paths: string[]): void => {
  try {
    const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string[]>
    all[scope] = paths
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
  } catch { /* private mode / blocked storage: recents are a convenience only */ }
}

/**
 * "Recientes": the last menu pages this person opened in this store, one click away
 * (like recent chats in a chat app). Per browser and per store; never required to navigate.
 */
export function AsideRecents ({ entries, pathname, scope = 'default', limit = 5, collapsible = false, badges }: AsideRecentsProps): React.ReactElement | null {
  const [paths, setPaths] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const listId = useId()
  const byPathname = useMemo(() => {
    const map = new Map<string, AsideNavEntry>()
    for (const entry of entries) {
      const key = `/${entry.path.split('?')[0].replace(/^\/+/, '')}`
      if (!map.has(key)) map.set(key, entry)
    }
    return map
  }, [entries])

  useEffect(() => { setPaths(read(scope)) }, [scope])

  // Record the visit (only pages that exist in the menu).
  useEffect(() => {
    if (!byPathname.has(pathname)) return
    setPaths(previous => {
      const next = [pathname, ...previous.filter(path => path !== pathname)].slice(0, limit + 1)
      write(scope, next)
      return next
    })
  }, [pathname, byPathname, scope, limit])

  // The current page is already highlighted in the menu: show the others.
  const items = paths.filter(path => path !== pathname && byPathname.has(path)).slice(0, limit)
  if (items.length === 0) return null

  return (
    <nav className={styles.recents} aria-label='Recientes'>
      {collapsible
        ? (
          <button type='button' className={`${styles.heading} ${styles.toggle}`} aria-expanded={open} aria-controls={listId} onClick={() => setOpen(previous => !previous)}>
            Recientes
            <svg aria-hidden='true' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' className={styles.chevron} data-open={open}>
              <path d='m6 9 6 6 6-6' />
            </svg>
          </button>
          )
        : <p className={styles.heading}>Recientes</p>}
      <div id={listId} className={styles.list} hidden={collapsible && !open}>
        {items.map(path => {
          const entry = byPathname.get(path)
          return entry != null ? <CustomLinkAside key={path} mPath={entry.path} mName={entry.name} mIcon={entry.icon} badge={resolveBadge(badges, entry.path)} /> : null
        })}
      </div>
    </nav>
  )
}
