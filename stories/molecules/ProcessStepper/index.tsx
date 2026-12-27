'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../../atoms/Icon'
import { formatNumber } from '../../../utils/numberLocale'
import style from './styles.module.css'

/**
 * State of one step of a process:
 * - `done`: finished; may be revisited through `onSelect`.
 * - `current`: the step the operator is on (only one is expected).
 * - `pending`: not reached yet.
 * - `blocked`: cannot be reached until something external changes; `reason` explains what.
 */
export type ProcessStepStatus = 'done' | 'current' | 'pending' | 'blocked'

/** One step of the process. */
export interface ProcessStep {
  /** Stable key, also the value passed to `onSelect`. */
  id: string
  label: string
  /** Secondary text under the label. */
  description?: string
  status: ProcessStepStatus
  /** Visible explanation of why the step is blocked. Ignored unless `status` is `blocked`. */
  reason?: string
  /**
   * Overrides which steps `onSelect` can open. Omitted: only `done` and `current`. `true` opens a `pending` step that is
   * already reachable; `false` locks a finished one (e.g. nothing can change after confirming). `blocked` never opens.
   */
  selectable?: boolean
}

/** Layout the stepper renders with. `auto` leaves the choice to the 560 px container query. */
export type ProcessStepperLayout = 'auto' | 'full' | 'compact'

export interface ProcessStepperProps {
  steps: readonly ProcessStep[]
  /** Accessible name of the step list. */
  ariaLabel?: string
  /** Optional navigation. Only `done` and `current` steps become buttons; other steps never call it. */
  onSelect?: (id: string) => void
  /**
   * Container width (px) under which the compact summary replaces the horizontal list.
   * Omitted: a CSS container query switches at 560 px (no JavaScript, SSR-safe).
   * A number measures the container with `ResizeObserver`; `0` always shows the full list and
   * `Infinity` always shows the compact summary.
   */
  compactBelow?: number
  className?: string
  /** `compact`: marker and label on one line and a one-line summary, for headers with little height. */
  density?: 'default' | 'compact'
}

/** Visually hidden status text, so the state never depends on color or icon alone. */
export const PROCESS_STEP_STATUS_TEXT: Readonly<Record<ProcessStepStatus, string>> = {
  done: 'Completado',
  current: 'Paso actual',
  pending: 'Pendiente',
  blocked: 'Bloqueado'
}

/**
 * Index of the step that represents "where the process is": the `current` step, else the first
 * `blocked` one, else the first `pending` one. All steps done (or no steps) returns -1.
 * @param steps ordered steps
 * @returns zero-based index or -1
 */
export const resolveActiveStepIndex = (steps: readonly ProcessStep[]): number => {
  for (const status of ['current', 'blocked', 'pending'] as const) {
    const index = steps.findIndex(step => step.status === status)
    if (index !== -1) return index
  }
  return -1
}

/**
 * Layout for an explicit `compactBelow`: `0` is always full, `Infinity` always compact, any
 * other threshold compares the measured width (unknown width keeps the CSS-driven `auto`).
 * @param compactBelow threshold in px, or undefined for the CSS container query
 * @param width measured container width in px, or null before the first measurement
 * @returns layout to render
 */
export const resolveStepperLayout = (compactBelow: number | undefined, width: number | null): ProcessStepperLayout => {
  if (compactBelow === undefined || Number.isNaN(compactBelow)) return 'auto'
  if (compactBelow <= 0) return 'full'
  if (compactBelow === Number.POSITIVE_INFINITY) return 'compact'
  if (width === null) return 'auto'
  return width < compactBelow ? 'compact' : 'full'
}

/** Width of the observed element, or null when `ResizeObserver` is not available or not needed. */
function useContainerWidth (ref: React.RefObject<HTMLElement | null>, enabled: boolean): number | null {
  const [width, setWidth] = useState<number | null>(null)
  useEffect(() => {
    const element = ref.current
    if (!enabled || element === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      const entry = entries[entries.length - 1]
      if (entry !== undefined) setWidth(entry.contentRect.width)
    })
    observer.observe(element)
    return () => { observer.disconnect() }
  }, [ref, enabled])
  return width
}

/** Status marker: check when done, lock when blocked, the step number otherwise. */
function Marker ({ status, position }: { status: ProcessStepStatus, position: number }): React.ReactElement {
  return (
    <span className={style.marker} aria-hidden='true'>
      {status === 'done' && <Icon icon='IconMiniCheck' size={12} color='currentColor' style={{ cursor: 'inherit' }} />}
      {status === 'blocked' && <Icon icon='IconLock' size={14} color='currentColor' style={{ cursor: 'inherit' }} />}
      {(status === 'current' || status === 'pending') && formatNumber(position)}
    </span>
  )
}

/**
 * Progress of a multi-step process (e.g. a refund: select, review, approve, settle).
 * Not a tab bar: each step carries its own state, blocked steps show why, and only finished or
 * current steps are navigable unless `selectable` says otherwise. Wide containers get a horizontal list with connectors; narrow ones
 * get "Paso N de M · label" with a progress bar and a button that expands the full list.
 */
export function ProcessStepper ({
  steps, ariaLabel = 'Progreso del proceso', onSelect, compactBelow, className, density = 'default'
}: ProcessStepperProps): React.ReactElement {
  const id = useId()
  const listId = `${id}-steps`
  const rootRef = useRef<HTMLDivElement>(null)
  const measure = compactBelow !== undefined && compactBelow > 0 && Number.isFinite(compactBelow)
  const width = useContainerWidth(rootRef, measure)
  const layout = resolveStepperLayout(compactBelow, width)
  const [expanded, setExpanded] = useState(false)

  const total = steps.length
  const doneCount = steps.filter(step => step.status === 'done').length
  const activeIndex = resolveActiveStepIndex(steps)
  const active = activeIndex === -1 ? undefined : steps[activeIndex]
  const summary = active === undefined
    ? `${formatNumber(doneCount)} de ${formatNumber(total)} pasos completados`
    : `Paso ${formatNumber(activeIndex + 1)} de ${formatNumber(total)} · ${active.label}`
  const progress = total === 0 ? 0 : (doneCount / total) * 100

  return (
    <div ref={rootRef} className={[style.stepper, className].filter(Boolean).join(' ')}>
      <div className={style.inner} data-layout={layout} data-density={density} data-expanded={expanded}>
        <div className={style.summary}>
          <p className={style.summary_text}>
            {summary}
            {active?.status === 'blocked' && <span className={style.summary_blocked}> · {PROCESS_STEP_STATUS_TEXT.blocked}</span>}
          </p>
          <div className={style.bar} aria-hidden='true'><span className={style.bar_fill} style={{ width: `${progress}%` }} /></div>
          <button
            type='button' className={style.toggle} aria-expanded={expanded} aria-controls={listId}
            onClick={() => { setExpanded(previous => !previous) }}
          >
            {expanded ? 'Ocultar pasos' : 'Ver todos los pasos'}
            <span className={style.toggle_icon} aria-hidden='true'><Icon icon='IconArrowBottom' size={10} color='currentColor' style={{ cursor: 'inherit' }} /></span>
          </button>
        </div>

        <ol id={listId} className={style.list} aria-label={ariaLabel}>
          {steps.map((step, index) => {
            const blocked = step.status === 'blocked'
            const reason = blocked ? step.reason?.trim() ?? '' : ''
            const reasonId = reason.length > 0 ? `${id}-${step.id}-reason` : undefined
            const navigable = onSelect !== undefined && !blocked && (step.selectable ?? (step.status === 'done' || step.status === 'current'))
            const content = (
              <>
                <Marker status={step.status} position={index + 1} />
                <span className={style.text}>
                  <span className={style.label}>{step.label}</span>
                  <span className={style.sr_only}> ({PROCESS_STEP_STATUS_TEXT[step.status]})</span>
                  {step.description !== undefined && step.description !== '' && <span className={style.description}>{step.description}</span>}
                </span>
              </>
            )
            return (
              <li
                key={step.id} className={style.step} data-status={step.status}
                aria-current={step.status === 'current' ? 'step' : undefined}
                aria-disabled={blocked ? 'true' : undefined} aria-describedby={reasonId}
              >
                {navigable
                  ? <button type='button' className={style.head} onClick={() => { onSelect(step.id) }}>{content}</button>
                  : <div className={style.head}>{content}</div>}
                {blocked && (
                  <p id={reasonId} className={style.reason}>
                    <span aria-hidden='true'><Icon icon='IconWarning' size={14} color='currentColor' style={{ cursor: 'inherit' }} /></span>
                    <span>{reason.length > 0 ? reason : PROCESS_STEP_STATUS_TEXT.blocked}</span>
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
