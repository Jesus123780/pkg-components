'use client'

import React, { type ReactElement, type ReactNode } from 'react'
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
  /** Name of an `Icon`, or an icon element (e.g. an inline SVG), that represents the reason of the empty state. */
  icon: string | ReactElement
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
  /**
   * `outlined` = dashed frame of its own (default); `plain` = no frame, fills and centers in its
   * host (a widget or card that already draws one), round icon badge, and drops the description
   * when the host container is small.
   */
  appearance?: 'outlined' | 'plain'
  /**
   * `badge` (default): the icon sits in a 44 px badge. `illustration`: an element icon
   * (e.g. an inline SVG illustration) keeps its own proportions, up to 96 px wide, without
   * the badge background, so it never overflows onto the text.
   */
  iconSize?: 'badge' | 'illustration'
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
  appearance = 'outlined',
  iconSize = 'badge',
  className,
  reason
}) => (
  <div
    className={[styles.root, className].filter(Boolean).join(' ')}
    data-appearance={appearance}
    data-layout={layout}
    data-reason={reason}
    data-tone={tone}
    role={tone === 'error' ? 'alert' : 'status'}
  >
    <span aria-hidden='true' className={styles.badge} data-size={iconSize}>
      {typeof icon === 'string' ? <Icon color='currentColor' icon={icon} size={22} /> : icon}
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
