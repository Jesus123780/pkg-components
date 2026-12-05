import type { ComponentPropsWithoutRef } from 'react'
import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

interface QuickMenuItemContentProps {
  icon: string
  label: string
  hint?: string
}

export function QuickMenuItemContent ({ icon, label, hint }: QuickMenuItemContentProps) {
  return (
    <>
      <span className={styles.quick_icon} aria-hidden='true'>
        <Icon icon={icon} size={18} color='var(--color-icons-primary)' style={{ cursor: 'inherit' }} />
      </span>
      <span className={styles.quick_text}>
        <span className={styles.quick_label}>{label}</span>
        {hint && <span className={styles.quick_hint}>{hint}</span>}
      </span>
    </>
  )
}

export function QuickMenuItem ({
  icon, label, hint, ...buttonProps
}: QuickMenuItemContentProps & Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'className' | 'type'>) {
  return (
    <button type='button' className={styles.quick_item} {...buttonProps}>
      <QuickMenuItemContent icon={icon} label={label} hint={hint} />
    </button>
  )
}
