'use client'

import React, { type ReactNode } from 'react'
import { Icon } from '../../atoms'
import styles from './styles.module.css'

export type ContextualEmptyStateTone = 'neutral' | 'info' | 'warning' | 'error'

export interface ContextualEmptyStateAction {
  id: string
  label: string
  onClick: () => void
  /** `primary` = main next step; `secondary` = outlined; `link` = text action. Default `secondary`. */
  variant?: 'primary' | 'secondary' | 'link'
  /** Name of an `Icon` shown before the label. */
  icon?: string
  disabled?: boolean
}

export interface ContextualEmptyStateProps {
  /** Name of an `Icon` that represents the reason of the empty state. */
  icon: string
  title: string
  description?: ReactNode
  /** Visual tone: `error` is announced as an alert, the rest as a status. Default `neutral`. */
  tone?: ContextualEmptyStateTone
  /** Contextual next steps; render only those the user is allowed to do. */
  actions?: readonly ContextualEmptyStateAction[]
  /** Small text under the actions (e.g. what is kept when acting). */
  footnote?: ReactNode
  /** `inline` = horizontal row for cards and charts; `stacked` = centered column. Default `inline`. */
  layout?: 'inline' | 'stacked'
  className?: string
  /** Stable hook for tests that tells the reason of the state (no-data, no-period, error…). */
  reason?: string
}

/**
 * Compact empty state for cards, charts and tables: tells WHY there is
 * nothing to show and offers the next steps that apply to that reason
 * (register the first record, change the period, clear a filter, retry).
 *
 * It is purely presentational: the host decides the reason and which actions
 * the user is allowed to take.
 *
 * @param props - See {@link ContextualEmptyStateProps}.
 * @returns The empty state.
 */
export const ContextualEmptyState: React.FC<ContextualEmptyStateProps> = ({
  icon,
  title,
  description,
  tone = 'neutral',
  actions = [],
  footnote,
  layout = 'inline',
  className,
  reason
}) => (
  <div
    className={[styles.root, className].filter(Boolean).join(' ')}
    data-layout={layout}
    data-reason={reason}
    data-tone={tone}
    role={tone === 'error' ? 'alert' : 'status'}
  >
    <span aria-hidden='true' className={styles.badge}>
      <Icon color='currentColor' icon={icon} size={22} />
    </span>
    <div className={styles.body}>
      <p className={styles.title}>{title}</p>
      {Boolean(description) && <p className={styles.description}>{description}</p>}
      {Boolean(footnote) && <p className={styles.footnote}>{footnote}</p>}
    </div>
    {actions.length > 0 && (
      <div className={styles.actions}>
        {actions.map((action) => (
          <button
            className={styles.action}
            data-variant={action.variant ?? 'secondary'}
            disabled={action.disabled}
            key={action.id}
            onClick={action.onClick}
            type='button'
          >
            {action.icon != null && action.icon !== '' && <Icon color='currentColor' icon={action.icon} size={14} />}
            {action.label}
          </button>
        ))}
      </div>
    )}
  </div>
)
