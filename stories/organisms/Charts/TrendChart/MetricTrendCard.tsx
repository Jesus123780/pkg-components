'use client'

import React, { useEffect, useId, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon, Text } from '../../../atoms'
import { Options } from '../../../molecules/Acordion'
import { CounterAnimation } from '../../../molecules/CounterAnimation'
import { Skeleton } from '../../../molecules/Skeleton'
import styles from './MetricTrendCard.module.css'
import type { TrendDash } from './types'

export interface MetricTrendCardOption {
  value: string
  label: string
  disabled?: boolean
  /** Explains why the option is disabled or what it does. */
  hint?: string
}

export interface MetricTrendCardControl {
  /** Accessible name of the group (e.g. "Granularidad"). */
  label: string
  value: string
  options: readonly MetricTrendCardOption[]
  onChange: (value: string) => void
}

export interface MetricTrendCardPeriod {
  /** Selected period id. */
  value: string
  options: ReadonlyArray<{ value: string, label: string }>
  onChange: (value: string) => void
  /** Shown when the selected period needs explicit dates (YYYY-MM-DD). */
  customRange?: {
    from: string
    to: string
    /** Latest selectable date (e.g. today in the business timezone). */
    max?: string
    onChange: (range: { from: string, to: string }) => void
  }
}

export interface MetricTrendCardDelta {
  /** Already formatted variation (e.g. "+12,4 %"). */
  text: string
  direction: 'up' | 'down' | 'flat' | 'unknown'
  /** Context of the comparison (e.g. "vs. periodo anterior"). */
  caption?: string
  /**
   * Judgment of the variation, independent of its direction: a drop in costs
   * can be good and a drop in profit bad. Default: judged by `direction`.
   */
  tone?: 'good' | 'bad' | 'neutral'
}

export interface MetricTrendCardHero {
  label: string
  /** Already formatted main figure. */
  value: string
  /**
   * Optional raw figure to animate the main value with CounterAnimation.
   * `format(amount)` must produce the same text as `value`, which stays the accessible text.
   */
  animated?: { amount: number, format: (value: number) => string }
  delta?: MetricTrendCardDelta
  note?: string
}

export interface MetricTrendCardMetric {
  id: string
  label: string
  /** Already formatted figure; "—" when the indicator is not available. */
  value: string
  color?: string
  dash?: TrendDash
  /** Whether its series is currently drawn. */
  active?: boolean
  /** A metric without a series (informative only) is not a button. */
  selectable?: boolean
  disabled?: boolean
  hint?: string
  /** Category shown as a group heading (ventas, impuestos…). */
  group?: string
  /** Previous-period figure, already formatted. */
  previous?: string
  /** Variation against the previous period, already formatted. */
  delta?: MetricTrendCardDelta
  /** The figure is a loss (negative where negative is bad). */
  loss?: boolean
  /** Why the figure cannot be shown ("información insuficiente"). */
  insufficient?: string
}

export interface MetricTrendCardBreakdownRow {
  id: string
  label: string
  value: string
  /** How the figure is obtained. */
  formula?: string
  tone?: 'default' | 'negative' | 'muted' | 'total'
}

export interface MetricTrendCardProps {
  title: string
  /** Name of an `Icon` shown in a badge before the title. */
  icon?: string
  description?: string
  /** Selected period, already formatted. */
  periodLabel?: string
  hero?: MetricTrendCardHero
  metrics?: readonly MetricTrendCardMetric[]
  onToggleMetric?: (id: string) => void
  /** Period selector. Omit it when the period is owned by the host screen. */
  period?: MetricTrendCardPeriod
  /** Segmented controls shown in the header (granularity, mode, view…). */
  controls?: readonly MetricTrendCardControl[]
  /** Extra header actions. */
  actions?: ReactNode
  /**
   * Row below the header for the active filters (chips + "clear"). It stays
   * visible in every status so a filter can be removed from an empty or failed view.
   */
  filters?: ReactNode
  /** Adds the "expand" action. Default `true`. */
  expandable?: boolean
  /** `loading` = first load; `error`/`offline` = nothing to show. */
  status?: 'ready' | 'loading' | 'error' | 'offline'
  errorMessage?: string
  onRetry?: () => void
  /** Background update: the previous content stays visible. */
  refreshing?: boolean
  /** Notice for partial or limited information. */
  notice?: string
  breakdown?: {
    title?: string
    rows: readonly MetricTrendCardBreakdownRow[]
    footnote?: string
  }
  /** The chart. */
  children?: ReactNode
  /**
   * `compact` (phones): the chart follows the protagonist figure and the indicators
   * and segmented controls fold into a disclosure, so the chart is visible at a glance.
   */
  density?: 'default' | 'compact'
  className?: string
}

const DASH: Record<TrendDash, string | undefined> = { solid: undefined, dashed: '5 4', dotted: '1.5 4' }

const DELTA_GLYPH: Record<MetricTrendCardDelta['direction'], string> = {
  up: '▲',
  down: '▼',
  flat: '■',
  unknown: ''
}

/**
 * Segmented single-choice control (radio group semantics).
 *
 * @param props - Control definition.
 * @returns The control.
 */
const Segmented: React.FC<MetricTrendCardControl> = ({ label, value, options, onChange }) => (
  <div aria-label={label} className={styles.segmented} role='radiogroup'>
    {options.map((option) => (
      <button
        aria-checked={option.value === value}
        className={styles.segment}
        disabled={option.disabled}
        key={option.value}
        onClick={() => onChange(option.value)}
        role='radio'
        title={option.hint}
        type='button'
      >
        {option.label}
      </button>
    ))}
  </div>
)

/**
 * Card that frames a trend chart with its reading hierarchy: header (title,
 * period, controls), protagonist figure, secondary indicators that toggle
 * their series, the chart itself and an expandable financial breakdown.
 *
 * It only lays out what it receives: figures arrive formatted and it never
 * computes, rounds or fetches anything.
 *
 * @param props - See {@link MetricTrendCardProps}.
 * @returns The card.
 */
export const MetricTrendCard: React.FC<MetricTrendCardProps> = ({
  title,
  icon,
  description,
  periodLabel,
  hero,
  metrics = [],
  onToggleMetric,
  period,
  controls = [],
  actions,
  filters,
  expandable = true,
  status = 'ready',
  errorMessage,
  onRetry,
  refreshing = false,
  notice,
  breakdown,
  children,
  density = 'default',
  className
}) => {
  const titleId = useId()
  const compact = density === 'compact'
  const [expanded, setExpanded] = useState(false)
  const [breakdownOpen, setBreakdownOpen] = useState(false)

  useEffect(() => {
    if (!expanded) return undefined
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [expanded])

  const groups: Array<{ name: string, items: MetricTrendCardMetric[] }> = []
  metrics.forEach((metric) => {
    const name = metric.group ?? ''
    const group = groups.find((candidate) => candidate.name === name)
    if (group != null) group.items.push(metric)
    else groups.push({ name, items: [metric] })
  })

  const renderMetric = (metric: MetricTrendCardMetric): ReactNode => {
    const content = (
      <>
        <span className={styles.metricHead}>
          <svg aria-hidden='true' className={styles.metricSwatch} height='8' viewBox='0 0 16 8' width='16'>
            <line
              stroke={metric.color ?? 'currentColor'}
              strokeDasharray={DASH[metric.dash ?? 'solid']}
              strokeLinecap='round'
              strokeWidth='2.5'
              x1='2'
              x2='14'
              y1='4'
              y2='4'
            />
          </svg>
          <span className={styles.metricLabel}>{metric.label}</span>
        </span>
        {metric.insufficient
          ? (
            <span className={styles.metricInsufficient}>
              <strong>Información insuficiente</strong>
              <span>{metric.insufficient}</span>
            </span>
            )
          : (
            <>
              {metric.value !== '' && (
                <span className={styles.metricValue} data-loss={metric.loss === true ? true : undefined}>{metric.value}</span>
              )}
              {metric.previous !== undefined && (
                <span className={styles.metricMeta}>Anterior: {metric.previous}</span>
              )}
              {metric.delta != null && (
                <span className={styles.metricDelta} data-direction={metric.delta.direction} data-tone={metric.delta.tone}>
                  {metric.delta.direction !== 'unknown' && <span aria-hidden='true'>{DELTA_GLYPH[metric.delta.direction]} </span>}
                  {metric.delta.text}
                </span>
              )}
            </>
            )}
      </>
    )

    if (metric.selectable === false || onToggleMetric == null) {
      return <div className={styles.metric} data-static title={metric.hint}>{content}</div>
    }

    return (
      <button
        aria-pressed={Boolean(metric.active)}
        className={styles.metric}
        disabled={metric.disabled}
        onClick={() => onToggleMetric(metric.id)}
        title={metric.hint}
        type='button'
      >
        {content}
      </button>
    )
  }

  const body = (): ReactNode => {
    if (status === 'loading') {
      return (
        <div aria-busy='true' aria-label='Cargando información' className={styles.loading} role='status'>
          <Skeleton height={260} />
        </div>
      )
    }

    if (status === 'error' || status === 'offline') {
      return (
        <div className={styles.error} role='alert'>
          <Text as='p' className={styles.errorTitle} size='md' weight={600}>
            {status === 'offline' ? 'Sin conexión con el servidor' : 'No se pudo cargar la información'}
          </Text>
          <Text as='p' className={styles.errorText} size='sm'>
            {errorMessage ?? (status === 'offline'
              ? 'Revisa la conexión e inténtalo de nuevo. No se muestran cifras sin confirmar.'
              : 'Inténtalo de nuevo en unos segundos.')}
          </Text>
          {onRetry != null && (
            <button className={styles.retry} onClick={onRetry} type='button'>Reintentar</button>
          )}
        </div>
      )
    }

    const heroNode = hero != null && (
      <div className={styles.hero}>
        <Text as='span' className={styles.heroLabel} size='sm' weight={600}>{hero.label}</Text>
        <div className={styles.heroFigure}>
          <span className={styles.heroValue}>
            {hero.animated != null
              ? (
                <CounterAnimation
                  animated
                  animation='reel'
                  ariaValueText={hero.value}
                  direction='decrease'
                  duration={900}
                  formatter={hero.animated.format}
                  number={hero.animated.amount}
                  size='1em'
                  stagger={45}
                  tone='neutral'
                />
                )
              : hero.value}
          </span>
          {hero.delta != null && (
            <span className={styles.delta} data-direction={hero.delta.direction} data-tone={hero.delta.tone}>
              <span aria-hidden='true'>{DELTA_GLYPH[hero.delta.direction]}</span>
              {hero.delta.text}
            </span>
          )}
        </div>
        {(hero.delta?.caption ?? hero.note) && (
          <Text as='span' className={styles.heroNote} size='sm'>
            {[hero.delta?.caption, hero.note].filter(Boolean).join(' · ')}
          </Text>
        )}
      </div>
    )

    const groupsNode = groups.length > 0 && (
      <div className={styles.metricGroups}>
        {groups.map((group) => (
          // Without a name the group does not reserve the heading column.
          <div className={styles.metricGroup} data-unnamed={group.name === '' || undefined} key={group.name || 'default'}>
            {group.name !== '' && (
              <Text as='span' className={styles.metricGroupName} size='sm' weight={700}>{group.name}</Text>
            )}
            <ul className={styles.metrics}>
              {group.items.map((metric) => <li key={metric.id}>{renderMetric(metric)}</li>)}
            </ul>
          </div>
        ))}
      </div>
    )

    // Compact: the active indicators stay visible (they are the chart legend); all of them fold.
    const activeMetrics = compact ? metrics.filter((metric) => metric.active === true) : []
    const activeNode = activeMetrics.length > 0 && (
      <div className={styles.metricGroups}>
        <div className={styles.metricGroup} data-unnamed>
          <ul aria-label='Indicadores en la gráfica' className={styles.metrics}>
            {activeMetrics.map((metric) => <li key={metric.id}>{renderMetric(metric)}</li>)}
          </ul>
        </div>
      </div>
    )

    return (
      <>
        {(hero != null || groups.length > 0) && (
          <div className={styles.summary}>
            {heroNode}
            {compact ? activeNode : groupsNode}
          </div>
        )}

        {notice && (
          <Text as='p' className={styles.notice} size='sm'>
            <Icon icon='IconInfo' size={14} />
            <span>{notice}</span>
          </Text>
        )}

        <div className={styles.chart}>{children}</div>

        {compact && (groups.length > 0 || controls.length > 0) && (
          <details className={styles.compactMore}>
            <summary className={styles.compactMoreSummary}>
              {groups.length > 0 ? `Indicadores (${metrics.length})` : 'Opciones de la gráfica'}
            </summary>
            <div className={styles.compactMoreBody}>
              {controls.length > 0 && (
                <div className={styles.compactControls}>
                  {controls.map((control) => <Segmented key={control.label} {...control} />)}
                </div>
              )}
              {groupsNode}
            </div>
          </details>
        )}

        {breakdown && breakdown.rows.length > 0 && (
          <Options
            active={breakdownOpen}
            className={styles.breakdown}
            density={density}
            handleClick={() => setBreakdownOpen((open) => !open)}
            label={breakdown.title ?? 'Desglose y cómo se calcula'}
            variant='ghost'
          >
            <dl className={styles.breakdownList}>
              {breakdown.rows.map((row) => (
                <div className={styles.breakdownRow} data-tone={row.tone ?? 'default'} key={row.id}>
                  <dt className={styles.breakdownLabel}>
                    {row.label}
                    {row.formula && <span className={styles.breakdownFormula}>{row.formula}</span>}
                  </dt>
                  <dd className={styles.breakdownValue}>{row.value}</dd>
                </div>
              ))}
            </dl>
            {breakdown.footnote && (
              <Text as='p' className={styles.breakdownFootnote} size='sm'>{breakdown.footnote}</Text>
            )}
          </Options>
        )}
      </>
    )
  }

  const backdrop = <div aria-hidden='true' className={styles.backdrop} onClick={() => setExpanded(false)} />
  const card = (
    <section
        aria-busy={status === 'loading' || refreshing}
        aria-labelledby={titleId}
        aria-modal={expanded || undefined}
        className={[styles.card, className].filter(Boolean).join(' ')}
        data-density={density}
        data-expanded={expanded || undefined}
        role={expanded ? 'dialog' : undefined}
      >
        <header className={styles.header}>
          <div className={styles.heading}>
            <div className={styles.titleRow}>
              {icon && (
                <span aria-hidden='true' className={styles.titleIcon}>
                  <Icon color='var(--color-icons-primary)' icon={icon} size={16} />
                </span>
              )}
              <Text as='h2' className={styles.title} id={titleId} size='xl' weight={700}>{title}</Text>
              {refreshing && (
                <span aria-label='Actualizando información' className={styles.refreshing} role='status' />
              )}
            </div>
            {(description ?? periodLabel) && (
              <Text as='p' className={styles.description} size='sm'>
                {periodLabel && <strong className={styles.period}>{periodLabel}</strong>}
                {periodLabel && description ? ' · ' : ''}
                {description}
              </Text>
            )}
          </div>

          <div className={styles.toolbar}>
            {period && (
              <div className={styles.periodPicker}>
                <select
                  aria-label='Periodo'
                  className={styles.select}
                  onChange={(event) => period.onChange(event.target.value)}
                  value={period.value}
                >
                  {period.options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                {period.customRange && (
                  <>
                    <input
                      aria-label='Desde'
                      className={styles.dateInput}
                      max={period.customRange.to || period.customRange.max}
                      onChange={(event) => period.customRange?.onChange({ from: event.target.value, to: period.customRange.to })}
                      type='date'
                      value={period.customRange.from}
                    />
                    <input
                      aria-label='Hasta'
                      className={styles.dateInput}
                      max={period.customRange.max}
                      min={period.customRange.from || undefined}
                      onChange={(event) => period.customRange?.onChange({ from: period.customRange.from, to: event.target.value })}
                      type='date'
                      value={period.customRange.to}
                    />
                  </>
                )}
              </div>
            )}
            {!compact && controls.map((control) => <Segmented key={control.label} {...control} />)}
            {actions}
            {expandable && (
              <button
                aria-label={expanded ? 'Reducir gráfica' : 'Ampliar gráfica'}
                aria-pressed={expanded}
                className={styles.iconButton}
                onClick={() => setExpanded((value) => !value)}
                title={expanded ? 'Reducir (Esc)' : 'Ampliar'}
                type='button'
              >
                <Icon icon='IconExpand' size={16} />
              </button>
            )}
          </div>
        </header>

        {filters && <div className={styles.filters}>{filters}</div>}

        {body()}
    </section>
  )

  // Expanded: fixed positioning must escape ancestors with transform/filter/contain, so it renders in <body>.
  if (expanded && typeof document !== 'undefined') {
    return createPortal(<>{backdrop}{card}</>, document.body)
  }
  return <>{card}</>
}
