import React from 'react'

import { getNumberLocale } from '../../../utils/numberLocale'
import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

export interface SummaryAction {
  id: string
  label: string
  count?: number
  icon?: string
  /** Omitir en acciones de navegación. */
  pressed?: boolean
  urgent?: boolean
  onClick: () => void
}

export interface ActionSummaryProps {
  label: string
  icon: string
  title: string
  description: string
  tone?: 'info' | 'attention' | 'neutral'
  actions?: readonly SummaryAction[]
}

/** Resumen contextual con accesos a los registros que requieren atención. */
export const ActionSummary = ({ label, icon, title, description, tone = 'info', actions = [] }: ActionSummaryProps): React.ReactElement => (
  <section aria-label={label} className={styles.root} data-tone={tone}>
    <div className={styles.message}>
      <span aria-hidden='true' className={styles.badge}><Icon color='currentColor' icon={icon} size={23} style={{ cursor: 'inherit' }} /></span>
      <div>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
      </div>
    </div>
    {actions.length > 0 && (
      <div className={styles.actions}>
        {actions.map(action => (
          <button
            aria-pressed={action.pressed}
            className={styles.button}
            data-urgent={action.urgent}
            key={action.id}
            onClick={action.onClick}
            type='button'
          >
            {action.icon != null && action.icon !== '' && <span aria-hidden='true'><Icon color='currentColor' icon={action.icon} size={17} /></span>}
            {action.count != null && <strong>{action.count.toLocaleString(getNumberLocale())}</strong>}
            {action.label}
            {action.pressed === undefined && <span aria-hidden='true'><Icon color='currentColor' icon='IconArrowRight' size={16} /></span>}
          </button>
        ))}
      </div>
    )}
  </section>
)
