import React, { type ReactNode } from 'react'

import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

export interface ActionListItemProps {
  icon: string
  label: string
  /** One line about what happens (shown under the label). */
  description?: string
  /** `danger` for destructive actions (unlink, delete): red text and icon. */
  tone?: 'default' | 'danger'
  onClick: () => void
  disabled?: boolean
}

/** Full-width action with icon, label and explanation, inside an `ActionList`. */
export const ActionListItem = ({ icon, label, description, tone = 'default', onClick, disabled = false }: ActionListItemProps) => (
  <li className={styles.item}>
    <button
      type='button'
      className={tone === 'danger' ? styles.buttonDanger : styles.button}
      onClick={onClick}
      disabled={disabled}
    >
      <span className={styles.icon} aria-hidden='true'>
        <Icon icon={icon} size={18} color='currentColor' style={{ cursor: 'inherit' }} />
      </span>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
      <span className={styles.chevron} aria-hidden='true'>
        <Icon icon='IconArrowRight' size={14} color='currentColor' style={{ cursor: 'inherit' }} />
      </span>
    </button>
  </li>
)

export interface ActionListProps {
  /** Accessible name of the group (e.g. "Acciones de WhatsApp"). */
  label: string
  /** Optional visible heading. */
  title?: string
  children: ReactNode
}

/**
 * Group of secondary actions of a card or panel, one per row with an
 * explanation, instead of a stack of outlined buttons. Put destructive
 * actions last with `tone='danger'`.
 */
export const ActionList = ({ label, title, children }: ActionListProps) => (
  <section className={styles.container} aria-label={label}>
    {title && <h3 className={styles.title}>{title}</h3>}
    <ul className={styles.list}>{children}</ul>
  </section>
)
