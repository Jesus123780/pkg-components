'use client'

import React, { useId } from 'react'
import { StatusTag, type StatusTone } from '../../atoms'
import styles from './styles.module.css'

/**
 * Severity of the outcome. It drives the accent and the live-region politeness; the meaning
 * is always in `title`, `description` and the facts (never color alone).
 * - info: nothing failed; the operator has a choice to make.
 * - warning: recoverable; the operation did not complete but nothing was lost.
 * - danger: definitive rejection.
 * - unknown: the outcome is not known yet (lost answer, timeout); do NOT retry blindly.
 */
export type OperationStatusTone = 'info' | 'warning' | 'danger' | 'unknown'

/** One answer the operator needs ("¿Se registró el dinero?" → "No"). */
export interface OperationStatusFact {
  label: string
  value: string
  tone: StatusTone
}

export interface OperationStatusProps {
  tone: OperationStatusTone
  /** What happened, in one line. */
  title: string
  /** What the operator should do now. */
  description?: React.ReactNode
  /** Short answers about consequences (money, record, cart). */
  facts?: readonly OperationStatusFact[]
  /** Reference the outcome refers to (e.g. sale code). */
  reference?: string
  /** Action buttons; the first one should be the recommended action. */
  actions?: React.ReactNode
  className?: string
}

/**
 * Outcome panel for operations with consequences (charging, refunding, closing a register).
 * Answers "what happened, what was recorded, what to do" without generic error copy.
 * Presentational only: no data fetching or business rules.
 */
export const OperationStatus: React.FC<OperationStatusProps> = ({
  tone,
  title,
  description,
  facts = [],
  reference,
  actions,
  className
}) => {
  const titleId = useId()
  const urgent = tone === 'danger' || tone === 'unknown'
  return (
    <section
      className={[styles.panel, className].filter(Boolean).join(' ')}
      data-tone={tone}
      role={urgent ? 'alert' : 'status'}
      aria-labelledby={titleId}
    >
      <header className={styles.header}>
        <h3 id={titleId} className={styles.title}>{title}</h3>
        {reference !== undefined && reference !== '' && <span className={styles.reference}>{reference}</span>}
      </header>
      {description !== undefined && description !== null && <div className={styles.description}>{description}</div>}
      {facts.length > 0 && (
        <dl className={styles.facts}>
          {facts.map(fact => (
            <div key={fact.label} className={styles.fact}>
              <dt>{fact.label}</dt>
              <dd><StatusTag tone={fact.tone} label={fact.value} size='sm' /></dd>
            </div>
          ))}
        </dl>
      )}
      {actions !== undefined && actions !== null && <div className={styles.actions}>{actions}</div>}
    </section>
  )
}
