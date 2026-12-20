'use client'

import Link from 'next/link'
import React, { useId, useState } from 'react'
import { Icon } from '../../atoms/Icon'
import styles from './styles.module.css'

/** One stage of a journey. */
export interface GuideStep {
  /** Stable key; matches `currentStepId` to mark "you are here". */
  id: string
  label: string
  /** Icon name from the `Icon` atom. */
  icon: string
  /** Destination. Omitted: the stage is shown without navigation (e.g. no permission). */
  href?: string
  /** One sentence shown as native tooltip and to assistive technology. */
  hint?: string
  /**
   * The journey skips this stage. It renders as a faded placeholder so the steps of every
   * journey stay aligned in the same columns.
   */
  skipped?: boolean
}

/** One way of completing the process (e.g. "with an order", "direct"). */
export interface GuideJourney {
  id: string
  title: string
  /** When this journey fits, in one short sentence. */
  description: string
  /** Short tag next to the title (e.g. "Más control", "Atajo"). */
  badge?: string
  /** `shortcut` draws dashed connectors to mark a shorter path. */
  variant?: 'standard' | 'shortcut'
  steps: readonly GuideStep[]
}

/** One explanation block. */
export interface GuideInsight {
  id: string
  icon: string
  title: string
  /** Short answer, always visible. */
  summary: string
  /** Longer explanation behind "Ver más" (progressive disclosure). */
  detail?: string
}

/** Something the user can do next. */
export interface GuideAction {
  id: string
  label: string
  description?: string
  icon: string
  /** Navigates. Takes precedence over `onClick`. */
  href?: string
  onClick?: () => void
  /** Highlights the recommended action. */
  primary?: boolean
}

/** Related screen. */
export interface GuideShortcut {
  id: string
  label: string
  icon: string
  /** Omitted: shown without navigation. */
  href?: string
  hint?: string
}

/** Frequent situation and how to solve it. */
export interface GuideTip {
  id: string
  title: string
  detail: string
}

export interface ContextualGuideProps {
  /** Lightweight header for a page toolbar. Narrow toolbars keep the disclosure button visible. */
  compact?: boolean
  /** What this screen is for, in one sentence. Always visible. */
  summary: string
  /** Accessible name of the guide region. */
  ariaLabel: string
  /** Icon of the current screen. */
  icon?: string
  /** Controlled open state; the caller persists the preference. */
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  journeysTitle?: string
  journeys?: readonly GuideJourney[]
  /** Step marked as "Estás aquí" in every journey that contains it. */
  currentStepId?: string
  insights?: readonly GuideInsight[]
  actionsTitle?: string
  actions?: readonly GuideAction[]
  shortcutsTitle?: string
  shortcuts?: readonly GuideShortcut[]
  /** Shortcut marked as current (for screens outside the journeys). */
  currentShortcutId?: string
  tipsTitle?: string
  tips?: readonly GuideTip[]
  /** Labels of the toggle while closed and open. */
  openLabel?: string
  closeLabel?: string
  /** Contextual notice with live data, rendered below the guide in both states. */
  children?: React.ReactNode
  className?: string
}

const cx = (...names: Array<string | false | undefined>): string => names.filter(Boolean).join(' ')

/**
 * Step node: link when it has a destination, plain element otherwise.
 * @param props step, whether it is the current one and its position
 * @returns the node
 */
const StepNode = ({ step, current }: { step: GuideStep, current: boolean }): React.ReactElement => {
  if (step.skipped === true) {
    return (
      <span className={cx(styles.node, styles.skipped)} aria-hidden='true'>
        <span className={styles.nodeIcon}><Icon icon={step.icon} size={18} /></span>
        <span className={styles.nodeLabel}>{step.label}</span>
      </span>
    )
  }
  const content = (
    <>
      <span className={styles.nodeIcon}><Icon icon={step.icon} size={18} /></span>
      <span className={styles.nodeLabel}>{step.label}</span>
      {current && <span className={styles.here}>Estás aquí</span>}
      {step.hint != null && step.hint !== '' && <span className={styles.srOnly}>. {step.hint}</span>}
    </>
  )
  const className = cx(styles.node, current && styles.current)
  return step.href != null && step.href !== ''
    ? <Link aria-current={current ? 'step' : undefined} className={cx(className, styles.nodeLink)} href={step.href} title={step.hint}>{content}</Link>
    : <span aria-current={current ? 'step' : undefined} className={className} title={step.hint}>{content}</span>
}

/**
 * Insight block with its optional "Ver más".
 * @param props insight
 * @returns the block
 */
const Insight = ({ insight }: { insight: GuideInsight }): React.ReactElement => {
  const [open, setOpen] = useState(false)
  const detailId = useId()
  return (
    <li className={styles.insight}>
      <span className={styles.insightIcon}><Icon icon={insight.icon} size={20} /></span>
      <div className={styles.insightBody}>
        <h4 className={styles.insightTitle}>{insight.title}</h4>
        <p className={styles.insightSummary}>{insight.summary}</p>
        {insight.detail != null && insight.detail !== '' && (
          <>
            <button aria-controls={detailId} aria-expanded={open} className={styles.more} onClick={() => setOpen(value => !value)} type='button'>
              {open ? 'Ver menos' : 'Ver más'}
              <span className={cx(styles.chevron, open && styles.chevronOpen)}><Icon icon='IconChevronDown' size={14} /></span>
            </button>
            <p className={styles.insightDetail} hidden={!open} id={detailId}>{insight.detail}</p>
          </>
        )}
      </div>
    </li>
  )
}

/**
 * Contextual onboarding for a screen that belongs to a multi-step process. Closed, it is a single
 * line; open, it shows the journeys as connected stages ("Estás aquí"), three short explanations
 * with progressive disclosure, what the user can do now and related screens. Content, permissions
 * and persistence of the open state belong to the caller.
 * @param props content and state
 * @returns the guide
 */
export const ContextualGuide = ({
  compact = false,
  summary,
  ariaLabel,
  icon = 'IconInfo',
  expanded,
  onExpandedChange,
  journeysTitle = 'Formas de hacerlo',
  journeys = [],
  currentStepId,
  insights = [],
  actionsTitle = '¿Qué puedo hacer ahora?',
  actions = [],
  shortcutsTitle = 'Relacionado',
  shortcuts = [],
  currentShortcutId,
  tipsTitle = 'Situaciones frecuentes',
  tips = [],
  openLabel = '¿Cómo funciona?',
  closeLabel = 'Ocultar guía',
  children,
  className
}: ContextualGuideProps): React.ReactElement => {
  const panelId = useId()
  const titleId = useId()
  const [tipsOpen, setTipsOpen] = useState(false)
  const tipsId = useId()
  const columns = journeys.reduce((max, journey) => Math.max(max, journey.steps.length), 0)
  const journeyStyle: React.CSSProperties & { '--guide-columns': number } = { '--guide-columns': columns }

  return (
    <section aria-label={ariaLabel} className={cx(styles.guide, compact && styles.compact, expanded && styles.open, className)}>
      <div className={styles.top}>
        {!compact && <span className={styles.topIcon}><Icon icon={icon} size={18} /></span>}
        <p className={styles.summary}>{summary}</p>
        <button aria-controls={panelId} aria-expanded={expanded} className={styles.toggle} onClick={() => onExpandedChange(!expanded)} type='button'>
          {compact && <Icon color='currentColor' icon='IconInfo' size={16} />}
          {expanded ? closeLabel : openLabel}
          <span className={cx(styles.chevron, expanded && styles.chevronOpen)}><Icon icon='IconChevronDown' size={14} /></span>
        </button>
      </div>

      <div className={styles.panel} hidden={!expanded} id={panelId}>
        {journeys.length > 0 && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle} id={titleId}>{journeysTitle}</h3>
            <ul aria-labelledby={titleId} className={styles.journeys} style={journeyStyle}>
              {journeys.map(journey => (
                <li className={cx(styles.journey, journey.variant === 'shortcut' && styles.shortcut)} key={journey.id}>
                  <div className={styles.journeyHead}>
                    <span className={styles.journeyTitle}>
                      {journey.title}
                      {journey.badge != null && journey.badge !== '' && <span className={styles.badge}>{journey.badge}</span>}
                    </span>
                    <span className={styles.journeyText}>{journey.description}</span>
                  </div>
                  <ol aria-label={journey.title} className={styles.track}>
                    {journey.steps.map(step => (
                      <li aria-hidden={step.skipped === true ? 'true' : undefined} className={cx(styles.stop, step.skipped === true && styles.stopSkipped)} key={step.id}>
                        <StepNode current={step.skipped !== true && step.id === currentStepId} step={step} />
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
          </div>
        )}

        {insights.length > 0 && (
          <ul aria-label='Cómo funciona' className={styles.insights}>
            {insights.map(insight => <Insight insight={insight} key={insight.id} />)}
          </ul>
        )}

        {actions.length > 0 && (
          <div className={styles.now}>
            <h3 className={styles.nowTitle}>
              <Icon icon='IconCompass' size={18} />
              {actionsTitle}
            </h3>
            <ul className={styles.actions}>
              {actions.map(action => {
                const body = (
                  <>
                    <span className={styles.actionIcon}><Icon icon={action.icon} size={18} /></span>
                    <span className={styles.actionText}>
                      <strong>{action.label}</strong>
                      {action.description != null && action.description !== '' && <span>{action.description}</span>}
                    </span>
                    <span aria-hidden='true' className={styles.actionArrow}>→</span>
                  </>
                )
                const actionClass = cx(styles.action, action.primary === true && styles.actionPrimary)
                return (
                  <li key={action.id}>
                    {action.href != null && action.href !== ''
                      ? <Link className={actionClass} href={action.href}>{body}</Link>
                      : <button className={actionClass} onClick={action.onClick} type='button'>{body}</button>}
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {(shortcuts.length > 0 || tips.length > 0) && (
          <div className={styles.footer}>
            {shortcuts.length > 0 && (
              <nav aria-label={shortcutsTitle} className={styles.shortcuts}>
                <span className={styles.footerLabel}>{shortcutsTitle}</span>
                {shortcuts.map(shortcut => {
                  const current = shortcut.id === currentShortcutId
                  const content = <><Icon icon={shortcut.icon} size={14} />{shortcut.label}</>
                  return shortcut.href != null && shortcut.href !== ''
                    ? <Link aria-current={current ? 'page' : undefined} className={cx(styles.chip, current && styles.chipCurrent)} href={shortcut.href} key={shortcut.id} title={shortcut.hint}>{content}</Link>
                    : <span className={cx(styles.chip, styles.chipStatic)} key={shortcut.id} title={shortcut.hint}>{content}</span>
                })}
              </nav>
            )}
            {tips.length > 0 && (
              <button aria-controls={tipsId} aria-expanded={tipsOpen} className={styles.more} onClick={() => setTipsOpen(value => !value)} type='button'>
                {tipsTitle} ({tips.length})
                <span className={cx(styles.chevron, tipsOpen && styles.chevronOpen)}><Icon icon='IconChevronDown' size={14} /></span>
              </button>
            )}
          </div>
        )}
        {tips.length > 0 && (
          <dl className={styles.tips} hidden={!tipsOpen} id={tipsId}>
            {tips.map(tip => (
              <div className={styles.tip} key={tip.id}>
                <dt>{tip.title}</dt>
                <dd>{tip.detail}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {children}
    </section>
  )
}
