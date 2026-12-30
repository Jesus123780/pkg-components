'use client'

import React, { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon, Text } from '../../../atoms'
import { Options } from '../../../molecules/Acordion'
import { CounterAnimation } from '../../../molecules/CounterAnimation'
import { InputDate } from '../../../molecules/Inputs/InputDate'
import { NewSelect } from '../../../molecules/Inputs/InputSelect.js/NewSelect'
import { SegmentedControl } from '../../../molecules/SegmentedControl'
import { Skeleton } from '../../../molecules/Skeleton'
import { toDayKey } from '../../../../utils/calendarDate'
import { isTopOverlay, markEscapeConsumed, registerOverlay, wasEscapeConsumed } from '../../../../utils/overlayStack'
import styles from './MetricTrendCard.module.css'
import type { TrendDash } from './types'
import { TrendRoomContext } from './TrendRoomContext'
import { useIsomorphicLayoutEffect } from './useElementWidth'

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
  /** `picker` layout: stays at hand even when its series is off. */
  quick?: boolean
}

/** A finding about the period (best day, average…). */
export interface MetricTrendCardInsight {
  id: string
  label: string
  /** Already formatted figure. */
  value: string
  /** When it happened or how it is measured. */
  detail?: string
  hint?: string
  /** Shows it in the chart (e.g. pins its point). */
  onSelect?: () => void
}

/** An optional layer of the chart (previous period, average line…). */
export interface MetricTrendCardSwitch {
  id: string
  label: string
  active: boolean
  onChange: (active: boolean) => void
  hint?: string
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
   * `grid` (default): every metric before the chart. `picker`: the active and `quick` ones in one row
   * and the rest, by group, behind «Indicadores», so the chart keeps the space.
   */
  metricsLayout?: 'grid' | 'picker'
  /** Metric under the pointer or the focus (null when it leaves), to emphasize its series. */
  onHighlightMetric?: (id: string | null) => void
  /** Findings of the period, next to the protagonist figure. */
  insights?: readonly MetricTrendCardInsight[]
  /** Optional layers, next to the controls (`picker` layout) or among the options (phones). */
  switches?: readonly MetricTrendCardSwitch[]
  /** Restores the default view. Omit it when nothing differs from it. */
  onReset?: () => void
  /** What is being updated, next to the period (e.g. "Actualizando a Este mes"). Takes no extra height. */
  refreshingLabel?: string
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

/** Native popovers (Chromium 114+, Safari 17+, Firefox 125+). */
const hasTopLayer = (): boolean => typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function'

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

/** Local date of a calendar day (no timezone shift). */
const toDate = (day: string | undefined): Date | undefined => {
  const match = DAY.exec(day ?? '')
  return match != null ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : undefined
}

const PeriodPicker: React.FC<MetricTrendCardPeriod & { expanded: boolean }> = ({ value, options, onChange, customRange, expanded }) => {
  const uid = useId()
  return (
    <div className={styles.periodPicker}>
      <div className={styles.periodSelect}>
        <NewSelect
          autoSelectDefault={false}
          density='compact'
          // A list moved to <body> would stay behind the expanded card, which lives in the top layer.
          floatingList={!expanded}
          getOptionLabel={(option) => option.label}
          getOptionValue={(option) => option.value}
          onValueChange={(next) => { if (next != null) onChange(String(next)) }}
          options={[...options]}
          title='Periodo'
          value={value}
        />
      </div>
      {customRange != null && (
        <>
          <InputDate
            date={toDate(customRange.from) ?? null}
            floating
            id={`${uid}-from`}
            label='Desde'
            labelPlacement='inside'
            maxDate={toDate(customRange.to !== '' ? customRange.to : customRange.max)}
            onChange={(date) => customRange.onChange({ from: toDayKey(date), to: customRange.to })}
            value={toDate(customRange.from) ?? null}
          />
          <InputDate
            date={toDate(customRange.to) ?? null}
            floating
            id={`${uid}-to`}
            label='Hasta'
            labelPlacement='inside'
            maxDate={toDate(customRange.max)}
            minDate={toDate(customRange.from)}
            onChange={(date) => customRange.onChange({ from: customRange.from, to: toDayKey(date) })}
            value={toDate(customRange.to) ?? null}
          />
        </>
      )}
    </div>
  )
}

const Segmented: React.FC<MetricTrendCardControl> = ({ label, value, options, onChange }) => (
  <SegmentedControl ariaLabel={label} className={styles.segmented} onChange={onChange} options={options} size='sm' value={value} />
)

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])'

/** Expanded, the page behind is covered: Tab goes round the card. */
const keepFocusInside = (event: KeyboardEvent, card: HTMLElement | null): void => {
  const items = card != null ? Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((item) => item.getClientRects().length > 0) : []
  if (card == null || items.length === 0) return
  const { activeElement } = document
  const outside = !card.contains(activeElement)
  const edge = event.shiftKey ? items[0] : items[items.length - 1]
  if (!outside && activeElement !== edge) return
  event.preventDefault()
  items[event.shiftKey ? items.length - 1 : 0].focus()
}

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
  metricsLayout = 'grid',
  onHighlightMetric,
  insights = [],
  switches = [],
  onReset,
  refreshingLabel,
  className
}) => {
  const titleId = useId()
  const compact = density === 'compact'
  const [expanded, setExpanded] = useState(false)
  const [breakdownOpen, setBreakdownOpen] = useState(false)

  const panelId = useId()
  const cardRef = useRef<HTMLElement | null>(null)
  const toggleRef = useRef<HTMLButtonElement | null>(null)
  const wasExpanded = useRef(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  // Height the chart may take while expanded (null: its usual height).
  const [room, setRoom] = useState<number | null>(null)
  const picker = metricsLayout === 'picker' && !compact

  useEffect(() => {
    if (!expanded) return undefined
    // Registered as an open layer: the shared Escape mark is only reset while one is registered.
    const layer = { getElement: () => cardRef.current }
    const unregister = registerOverlay(layer)
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Tab') {
        if (isTopOverlay(layer)) keepFocusInside(event, cardRef.current)
        return
      }
      if (event.key !== 'Escape' || event.defaultPrevented || wasEscapeConsumed() || !isTopOverlay(layer)) return
      markEscapeConsumed()
      setExpanded(false)
    }
    const measure = (): void => { setRoom(Math.max(240, Math.round(window.innerHeight * 0.5))) }
    measure()
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = 'hidden'
    // On window: after the lists and calendars inside, which listen on document and use the key first.
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', measure)
    return () => {
      unregister()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', measure)
      document.documentElement.style.overflow = overflow
      setRoom(null)
    }
  }, [expanded])

  // The button that opens and closes keeps the focus, also when the fallback moves the card to <body>.
  useEffect(() => {
    if (wasExpanded.current !== expanded) toggleRef.current?.focus({ preventScroll: true })
    wasExpanded.current = expanded
  }, [expanded])

  // Expanded in the top layer: the card escapes transformed or clipped ancestors without leaving its
  // place in the tree, so the chart is not mounted again and grows from the size it had.
  useIsomorphicLayoutEffect(() => {
    const card = cardRef.current
    if (!expanded || card === null || !hasTopLayer()) return undefined
    card.setAttribute('popover', 'manual')
    card.showPopover()
    return () => {
      if (card.matches(':popover-open')) card.hidePopover()
      card.removeAttribute('popover')
    }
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
        {metric.insufficient != null && metric.insufficient !== ''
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
        onBlur={onHighlightMetric != null ? () => onHighlightMetric(null) : undefined}
        onClick={() => onToggleMetric(metric.id)}
        onFocus={onHighlightMetric != null ? () => onHighlightMetric(metric.id) : undefined}
        onMouseEnter={onHighlightMetric != null ? () => onHighlightMetric(metric.id) : undefined}
        onMouseLeave={onHighlightMetric != null ? () => onHighlightMetric(null) : undefined}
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
          {picker && <Skeleton height={58} />}
          {picker && <Skeleton height={52} />}
          <Skeleton height={270} />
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
        {(hero.delta?.caption ?? hero.note ?? '') !== '' && (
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
          <div className={styles.metricGroup} data-unnamed={group.name === '' || undefined} key={group.name !== '' ? group.name : 'default'}>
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

    const insightsNode = insights.length > 0 && (
      <ul aria-label='Hallazgos del periodo' className={styles.insights}>
        {insights.map((insight) => {
          const content = (
            <>
              <span className={styles.insightLabel}>{insight.label}</span>
              <span className={styles.insightValue}>{insight.value}</span>
              {insight.detail != null && insight.detail !== '' && <span className={styles.insightDetail}>{insight.detail}</span>}
            </>
          )
          return (
            <li key={insight.id}>
              {insight.onSelect != null
                ? <button className={styles.insight} onClick={insight.onSelect} title={insight.hint} type='button'>{content}</button>
                : <div className={styles.insight} title={insight.hint}>{content}</div>}
            </li>
          )
        })}
      </ul>
    )

    const switchesNode = switches.length > 0 && (
      <div aria-label='Capas de la gráfica' className={styles.switches} role='group'>
        {switches.map((item) => (
          <button
            aria-pressed={item.active}
            className={styles.switch}
            key={item.id}
            onClick={() => item.onChange(!item.active)}
            title={item.hint}
            type='button'
          >
            {item.label}
          </button>
        ))}
      </div>
    )

    const resetNode = onReset != null && (
      <button className={styles.reset} onClick={onReset} type='button'>Restablecer vista</button>
    )

    // Active metrics double as the legend: they never hide behind the disclosure.
    const shown = metrics.filter((metric) => metric.active === true || (picker && metric.quick === true))
    const shownNode = shown.length > 0 && (
      <ul aria-label='Indicadores en la gráfica' className={picker ? styles.strip : styles.metrics}>
        {shown.map((metric) => <li data-active={metric.active === true || undefined} key={metric.id}>{renderMetric(metric)}</li>)}
      </ul>
    )

    const pickerNode = picker && groups.length > 0 && (
      <div className={styles.picker}>
        <div className={styles.pickerRow}>
          {shownNode}
          <button
            aria-controls={panelId}
            aria-expanded={pickerOpen}
            className={styles.pickerToggle}
            onClick={() => setPickerOpen((open) => !open)}
            type='button'
          >
            {pickerOpen ? 'Ocultar indicadores' : `Todos los indicadores (${metrics.length})`}
          </button>
        </div>
        <div className={styles.pickerPanel} hidden={!pickerOpen} id={panelId}>
          {pickerOpen && groupsNode}
          {resetNode}
        </div>
      </div>
    )

    const noticeNode = notice != null && notice !== '' && (
      <Text as='p' className={styles.notice} size='sm'>
        <Icon icon='IconInfo' size={14} />
        <span>{notice}</span>
      </Text>
    )

    return (
      <>
        {(hero != null || groups.length > 0) && (
          <div className={styles.summary}>
            {(heroNode != null || (!compact && insightsNode !== false)) && (
              <div className={styles.lead}>
                {heroNode}
                {!compact && insightsNode}
              </div>
            )}
            {picker && (controls.length > 0 || switches.length > 0) && (
              <div className={styles.chartControls}>
                {controls.map((control) => <Segmented key={control.label} {...control} />)}
                {switchesNode}
              </div>
            )}
            {picker ? pickerNode : compact ? shownNode : groupsNode}
          </div>
        )}

        {!picker && !compact && noticeNode}

        <div className={styles.chart}>
          <TrendRoomContext.Provider value={room}>{children}</TrendRoomContext.Provider>
        </div>

        {/* Under the chart, a notice that comes and goes with the period does not move it. */}
        {(picker || compact) && noticeNode}

        {/* Phones: the chart goes first and its findings read under it. */}
        {compact && insightsNode}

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
              {switchesNode}
              {groupsNode}
              {resetNode}
            </div>
          </details>
        )}

        {breakdown != null && breakdown.rows.length > 0 && (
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
                    {row.formula != null && row.formula !== '' && <span className={styles.breakdownFormula}>{row.formula}</span>}
                  </dt>
                  <dd className={styles.breakdownValue}>{row.value}</dd>
                </div>
              ))}
            </dl>
            {breakdown.footnote != null && breakdown.footnote !== '' && (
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
      ref={cardRef}
      role={expanded ? 'dialog' : undefined}
      >
      <header className={styles.header}>
        <div className={styles.heading}>
          <div className={styles.titleRow}>
            {icon != null && icon !== '' && (
              <span aria-hidden='true' className={styles.titleIcon}>
                <Icon color='var(--color-icons-primary)' icon={icon} size={16} />
              </span>
            )}
            <Text as='h2' className={styles.title} id={titleId} size='xl' weight={700}>{title}</Text>
            {refreshing && (
              <span aria-label='Actualizando información' className={styles.refreshing} role='status' />
            )}
          </div>
          {(description ?? periodLabel ?? '') !== '' && (
            <Text as='p' className={styles.description} size='sm'>
              {periodLabel != null && periodLabel !== '' && <strong className={styles.period}>{periodLabel}</strong>}
              {periodLabel != null && periodLabel !== '' && description != null && description !== '' ? ' · ' : ''}
              {refreshing && refreshingLabel != null && refreshingLabel !== '' ? <span className={styles.updating}>{refreshingLabel}</span> : description}
            </Text>
          )}
        </div>

        <div className={styles.toolbar}>
          {period != null && <PeriodPicker {...period} expanded={expanded} />}
          {!compact && !picker && controls.map((control) => <Segmented key={control.label} {...control} />)}
          {actions}
          {expandable && (
            <button
              aria-label={expanded ? 'Reducir gráfica' : 'Ampliar gráfica'}
              aria-pressed={expanded}
              className={styles.iconButton}
              onClick={() => setExpanded((value) => !value)}
              ref={toggleRef}
              title={expanded ? 'Reducir (Esc)' : 'Ampliar'}
              type='button'
            >
              <Icon icon='IconExpand' size={16} />
            </button>
          )}
        </div>
      </header>

      {filters != null && <div className={styles.filters}>{filters}</div>}

      {body()}
    </section>
  )

  if (!expanded || typeof document === 'undefined') return <>{card}</>
  // Without native popovers the card has to move to <body> to escape transformed ancestors.
  if (!hasTopLayer()) return createPortal(<>{backdrop}{card}</>, document.body)
  // Same position in the tree as the collapsed card: React keeps its state.
  return <>{card}{createPortal(backdrop, document.body)}</>
}
