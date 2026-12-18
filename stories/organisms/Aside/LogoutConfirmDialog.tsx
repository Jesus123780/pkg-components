'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Text } from '../../atoms'
import styles from './UserMenu.module.css'

export interface LogoutConfirmDialogProps {
  open: boolean
  onCancel: () => void
  /** Performs the logout; the dialog shows "Cerrando sesión…" while it runs. */
  onConfirm: () => void | Promise<void>
  appName?: string
  description?: string
  /** Optional identity shown in the dialog. */
  user?: { displayName: string, email?: string | null, avatar?: string | null, initials?: string } | null
}

/**
 * Single logout confirmation used by every entry point (user menu, header button):
 * focus on "Cerrar sesión", Esc and outside click cancel, Tab stays inside.
 */
export function LogoutConfirmDialog ({
  open, onCancel, onConfirm, appName = '',
  description = 'Tendrás que volver a iniciar sesión para acceder a tu comercio.', user
}: LogoutConfirmDialogProps): React.ReactElement | null {
  const [loggingOut, setLoggingOut] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    confirmRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !loggingOut) onCancel()
      if (event.key === 'Tab') {
        const focusables = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])')
        if (focusables == null || focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
    }
  }, [open, loggingOut, onCancel])

  if (!open || typeof document === 'undefined') return null

  const confirm = async (): Promise<void> => {
    setLoggingOut(true)
    try { await onConfirm() } finally { setLoggingOut(false) }
  }

  return createPortal(
    <div
      className={styles.overlay}
      onPointerDown={event => { if (event.target === event.currentTarget && !loggingOut) onCancel() }}
    >
      <div ref={dialogRef} role='alertdialog' aria-modal='true' aria-labelledby={titleId} className={styles.dialog}>
        <Text as='h2' id={titleId} className={styles.dialogTitle} customSize='1.375rem' weight={600} align='center'>
          {appName.trim() ? `¿Cerrar sesión de ${appName.trim()}?` : '¿Cerrar sesión?'}
        </Text>
        {user != null && (
          <div className={styles.dialogUser}>
            <span className={`${styles.avatar} ${styles.avatarLg}`} aria-hidden='true'>
              {user.avatar != null && user.avatar !== '' ? <img src={user.avatar} alt='' className={styles.avatarImg} /> : user.initials}
            </span>
            <div className={styles.identity}>
              <Text weight={600} customSize='0.9375rem' truncate>{user.displayName}</Text>
              {user.email != null && user.email !== '' && <Text customSize='0.8125rem' color='gray-dark' truncate>{user.email}</Text>}
            </div>
          </div>
        )}
        <Text as='p' customSize='0.875rem' color='gray-dark' align='center' lineHeight={1.5}>{description}</Text>
        <div className={styles.dialogActions}>
          <button ref={confirmRef} type='button' className={styles.dialogPrimary} disabled={loggingOut} aria-busy={loggingOut} onClick={() => { void confirm() }}>
            {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
          <button type='button' className={styles.dialogSecondary} disabled={loggingOut} onClick={onCancel}>Cancelar</button>
        </div>
      </div>
    </div>,
    document.body
  )
}
