'use client'

import React, { useCallback, useContext, useId, useMemo, useRef, useState } from 'react'
import { Text } from '../../../atoms'
import { useTrendInspection } from './inspection'
import {
  AXIS_X_HEIGHT,
  buildTrendGeometries,
  buildTrendScale,
  plottedReferences,
  resolveTrendHeight,
  resolveTrendSeries,
  toTrendDrawing,
  visibleTrendLabels
} from './model'
import { TREND_DASH_ARRAY } from './palette'
import styles from './TrendChart.module.css'
import { TrendCrosshair } from './TrendCrosshair'
import { TrendDataTable } from './TrendDataTable'
import { TrendLegend } from './TrendLegend'
import { TrendPlot } from './TrendPlot'
import { TrendRoomContext } from './TrendRoomContext'
import { TrendAnnouncer, TrendTooltip } from './TrendTooltip'
import type { TrendChartProps } from './types'
import { useElementWidth, useIsomorphicLayoutEffect } from './useElementWidth'
import { type TrendMotionScene, type TrendSeriesInk, useTrendMotion } from './useTrendMotion'
import { useTrendPointer } from './useTrendPointer'

export { resolveTrendHeight } from './model'
export { TREND_COLORS } from './palette'
export { useElementWidth } from './useElementWidth'

const NO_LABELS: readonly number[] = []
const MOTION_CLASSES = { axisLabel: styles.axisLabel, gridline: styles.gridline }

/**
 * Multi-series SVG trend chart.
 *
 * Several series on one shared time scale, an interactive legend, a neutral multi-value tooltip and
 * mouse / touch / keyboard inspection. Curves are shape preserving: they pass through the real points
 * and never overshoot them.
 *
 * When the data changes the drawing moves from what is on screen to the new one (`useTrendMotion`);
 * figures never move: the tooltip, the table and the announcements always read the originals.
 *
 * It is purely presentational: it does not fetch, aggregate or round figures.
 *
 * @param props - See {@link TrendChartProps}.
 * @returns The chart.
 */
export const TrendChart: React.FC<TrendChartProps> = ({
  labels,
  pointKeys,
  inspection: sharedInspection,
  showTooltip = true,
  referenceLines,
  highlightedSeriesId,
  onRangeSelect,
  showXAxis = true,
  axisWidth,
  barInset,
  dataTable = false,
  belowPlot,
  series,
  primarySeriesId,
  hiddenSeriesIds,
  defaultHiddenSeriesIds,
  onHiddenSeriesChange,
  tooltipLabels,
  pointStatuses,
  getTooltipRows,
  formatAxisValue,
  integerAxis,
  maxSeries,
  showLegend,
  height,
  ariaLabel,
  refreshing = false,
  emptyTitle = 'No hay datos para mostrar',
  emptyDescription = 'No hay información disponible para el periodo seleccionado.',
  className,
  legendAside,
  getPointAction,
  onPointSelect
}) => {
  const uid = useId().replace(/:/g, '')
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [plotRef, width, measured] = useElementWidth()
  const ownInspection = useTrendInspection()
  const inspection = sharedInspection ?? ownInspection

  const [internalHidden, setInternalHidden] = useState<readonly string[]>(defaultHiddenSeriesIds ?? [])
  const hidden = hiddenSeriesIds ?? internalHidden
  const count = labels.length

  // ---- Series of the scale ----------------------------------------------------------------
  const resolved = useMemo(
    () => resolveTrendSeries(series, hidden, primarySeriesId, count, pointStatuses),
    [series, hidden, primarySeriesId, count, pointStatuses]
  )
  const visible = useMemo(() => resolved.filter((item) => item.isVisible), [resolved])
  const primary = visible.find((item) => item.isPrimary) ?? null
  const unit = primary?.unit
  // One vertical scale per chart: only series sharing the primary unit are plotted.
  const sameUnit = useMemo(() => visible.filter((item) => item.unit === unit), [visible, unit])
  // Past the limit the extra series are not drawn (the primary always is).
  const plotted = useMemo(() => {
    if (maxSeries === undefined || sameUnit.length <= maxSeries) return sameUnit
    const rest = sameUnit.filter((item) => !item.isPrimary).slice(0, Math.max(maxSeries - 1, 0))
    return sameUnit.filter((item) => item.isPrimary || rest.includes(item))
  }, [sameUnit, maxSeries])
  const references = useMemo(() => plottedReferences(referenceLines, unit), [referenceLines, unit])

  // ---- Geometry ---------------------------------------------------------------------------
  const room = useContext(TrendRoomContext)
  const plotHeight = height ?? Math.max(resolveTrendHeight(width), room ?? 0)
  const svgHeight = plotHeight + (showXAxis ? AXIS_X_HEIGHT : 8)
  const scale = useMemo(() => buildTrendScale({
    plotted, references, width, height: plotHeight, integer: integerAxis ?? unit === 'count', unit, formatAxisValue, axisWidth, barInset
  }), [plotted, references, width, plotHeight, integerAxis, unit, formatAxisValue, axisWidth, barInset])
  const geometries = useMemo(() => buildTrendGeometries(plotted, scale), [plotted, scale])
  const labelIndexes = useMemo(() => (showXAxis ? visibleTrendLabels(labels, scale.box) : NO_LABELS), [showXAxis, labels, scale.box])
  const startIndex = useMemo(
    () => plotted.reduce((last, item) => Math.max(last, geometries[item.id].lastIndex), -1),
    [plotted, geometries]
  )

  // ---- Motion -----------------------------------------------------------------------------
  const keys = pointKeys != null && pointKeys.length === count ? pointKeys : labels
  const scene = useMemo((): TrendMotionScene | null => {
    if (count === 0 || plotted.length === 0) return null
    const ink: Record<string, TrendSeriesInk> = {}
    plotted.forEach((item) => {
      ink[item.id] = {
        color: item.color,
        strokeWidth: item.strokeWidth,
        dashArray: TREND_DASH_ARRAY[item.dash],
        endIndex: geometries[item.id].lastIndex,
        bars: item.kind === 'bar'
      }
    })
    return {
      drawing: toTrendDrawing(keys, unit ?? '', plotted, scale),
      box: scale.box,
      width,
      measured,
      ink,
      ticks: scale.ticks.map((tick, index) => ({ value: tick.value, label: scale.tickLabels[index] })),
      labels: labelIndexes.map((index) => ({ index, text: labels[index] }))
    }
  }, [keys, unit, plotted, scale, geometries, width, measured, labels, labelIndexes, count])
  useTrendMotion(svgRef, scene, MOTION_CLASSES)

  // ---- Inspection -------------------------------------------------------------------------
  const actionOf = useCallback(
    (index: number | null): string | null =>
      (index === null || onPointSelect == null || getPointAction == null ? null : getPointAction(index)),
    [getPointAction, onPointSelect]
  )
  // A pinned point belongs to its dates: another period releases it, new figures of the same one do not.
  const domain = keys.join('|')
  const { onKeyDown, ...pointer } = useTrendPointer({
    inspection, domain, count, box: scale.box, startIndex, actionOf, onPointSelect, onRangeSelect
  })
  useIsomorphicLayoutEffect(() => { inspection.reset() }, [inspection, domain])

  const toggleSeries = useCallback((id: string): void => {
    const next = hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id]
    if (hiddenSeriesIds === undefined) setInternalHidden(next)
    onHiddenSeriesChange?.(next)
  }, [hidden, hiddenSeriesIds, onHiddenSeriesChange])

  const rootClass = [styles.root, className].filter(Boolean).join(' ')
  const legend = (showLegend ?? series.length > 1) && (
    <TrendLegend aside={legendAside} onToggle={toggleSeries} series={resolved} unit={unit ?? null} />
  )

  if (count === 0) {
    return (
      <div className={rootClass}>
        <div className={styles.state} role='status'>
          <Text as='p' className={styles.stateTitle} size='md' weight={600}>{emptyTitle}</Text>
          <Text as='p' className={styles.stateText} size='sm'>{emptyDescription}</Text>
        </div>
      </div>
    )
  }

  if (visible.length === 0) {
    return (
      <div className={rootClass}>
        {legend}
        <div className={styles.state} role='status'>
          <Text as='p' className={styles.stateTitle} size='md' weight={600}>Todas las series están ocultas</Text>
          <Text as='p' className={styles.stateText} size='sm'>Activa al menos un indicador para ver la gráfica.</Text>
        </div>
      </div>
    )
  }

  const { box } = scale
  const actionable = onPointSelect != null && getPointAction != null
  const name = ariaLabel ?? `Gráfica de ${primary?.label ?? 'tendencia'}`

  return (
    <div className={rootClass} data-refreshing={refreshing || undefined}>
      {legend}
      {sameUnit.length > plotted.length && maxSeries !== undefined && (
        <p className={styles.limitNotice} role='status'>
          {`Se dibujan ${plotted.length} de ${sameUnit.length} series: el máximo por gráfica es ${maxSeries}. Oculta alguna para ver las demás.`}
        </p>
      )}

      <div
        aria-label={`${name}. Usa las flechas para recorrer los puntos${actionable ? ' y Enter para abrir su detalle' : ''}.`}
        className={styles.plot}
        onBlur={() => { inspection.reset() }}
        onKeyDown={onKeyDown}
        ref={plotRef}
        role='group'
        tabIndex={0}
      >
        <svg aria-hidden='true' className={styles.svg} height={svgHeight} ref={svgRef} viewBox={`0 0 ${width} ${svgHeight}`} width={width}>
          <TrendPlot
            geometries={geometries}
            highlightedSeriesId={highlightedSeriesId}
            labelIndexes={labelIndexes}
            labels={labels}
            plotted={plotted}
            references={references}
            scale={scale}
            statuses={pointStatuses}
            svgHeight={svgHeight}
            uid={uid}
            width={width}
          />
          <TrendCrosshair
            box={box}
            count={count}
            geometries={geometries}
            inspection={inspection}
            markerRadius={width < 420 ? 3.5 : 4.5}
            plotted={plotted}
          />
          <rect
            className={styles.hitArea}
            data-actionable={actionable || undefined}
            // Inside a draggable widget, a drag here selects a stretch instead of moving the widget.
            data-gs-no-drag={onRangeSelect ? '' : undefined}
            height={svgHeight - box.top}
            width={Math.max(box.right - box.left + 2 * scale.inset + 16, 0)}
            x={box.left - scale.inset - 8}
            y={box.top}
            {...pointer}
          />
        </svg>

        {startIndex < 0 && (
          <div className={styles.overlayState} role='status'>
            <Text as='p' className={styles.stateTitle} size='md' weight={600}>Datos no disponibles</Text>
            <Text as='p' className={styles.stateText} size='sm'>
              Aún no hay cifras confirmadas para los indicadores seleccionados.
            </Text>
          </div>
        )}

        {showTooltip && (
          <TrendTooltip
            actionOf={actionOf}
            box={box}
            getRows={getTooltipRows}
            inspection={inspection}
            labels={labels}
            series={visible}
            statuses={pointStatuses}
            tooltipLabels={tooltipLabels}
            width={width}
          />
        )}
        {/* A chart that follows another one is read by the one that owns the tooltip. */}
        {showTooltip && <TrendAnnouncer actionOf={actionOf} inspection={inspection} labels={labels} series={visible} tooltipLabels={tooltipLabels} />}
      </div>

      {belowPlot}

      {dataTable && (
        <TrendDataTable
          caption={ariaLabel ?? 'Tendencia por intervalo'}
          labels={labels}
          series={visible}
          statuses={pointStatuses}
          tooltipLabels={tooltipLabels}
        />
      )}
    </div>
  )
}
