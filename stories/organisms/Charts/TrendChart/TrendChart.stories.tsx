import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { numberFormat } from '../../../../utils'
import { MetricTrendCard } from './MetricTrendCard'
import { TREND_COLORS, TrendChart } from './TrendChart'
import type { TrendPointStatus, TrendSeries } from './types'

/**
 * Demo figures live only here (and in tests): production screens never fall
 * back to fictitious datasets.
 */
const DAYS = ['01 dic', '02 dic', '03 dic', '04 dic', '05 dic', '06 dic', '07 dic', '08 dic', '09 dic', '10 dic']
const GROSS = [182000, 96500, 0, 240300.5, 310000, 128900, 75000, 0, 198400, 265100]
const REFUNDS = [0, 12000, 0, 0, 45000, 0, 90000, 0, 0, 18000]
const NET = GROSS.map((value, index) => value - REFUNDS[index])
const PREVIOUS = [150000, 110000, 42000, 180000, 205000, 160000, 98000, 30000, 140000, 190000]
const ORDERS = [9, 5, 0, 12, 15, 7, 4, 0, 10, 13]

const money = (value: number): string => String(numberFormat(value) ?? '')

const moneySeries: TrendSeries[] = [
  { id: 'net', label: 'Ventas netas', values: NET, color: TREND_COLORS.green, unit: 'money', formatValue: money },
  { id: 'gross', label: 'Ventas brutas', values: GROSS, color: TREND_COLORS.blue, unit: 'money', dash: 'dashed', formatValue: money },
  { id: 'refunds', label: 'Devoluciones', values: REFUNDS, color: TREND_COLORS.red, unit: 'money', dash: 'dotted', formatValue: money },
  { id: 'previous', label: 'Periodo anterior', values: PREVIOUS, color: TREND_COLORS.muted, unit: 'money', dash: 'dashed', formatValue: money }
]

const meta: Meta<typeof TrendChart> = {
  tags: ['autodocs'],
  title: 'organisms/Charts/TrendChart',
  component: TrendChart,
  parameters: {
    docs: {
      description: {
        component: 'Muestra una o varias series a lo largo del tiempo. Mantén los valores de `series` en el mismo orden que `labels`.\n\n' +
          'Compara la interpolación lineal con los picos aislados. Las historias de devoluciones, períodos negativos y ventas en cero muestran cómo leer cambios alrededor del eje cero.'
      }
    },
    layout: 'padded'
  }
}
export default meta

type Story = StoryObj<typeof TrendChart>

export const SingleSeries: Story = {
  args: { labels: DAYS, series: [moneySeries[0]] }
}

export const MultiSeries: Story = {
  args: { labels: DAYS, series: moneySeries, defaultHiddenSeriesIds: ['refunds'] }
}

/** A lone spike between zeros: the curve stays on the baseline, never below it. */
export const SpikeWithoutOvershoot: Story = {
  args: {
    labels: DAYS,
    series: [{ id: 'net', label: 'Ventas netas', values: [0, 0, 0, 0, 480000, 0, 0, 0, 0, 0], formatValue: money }]
  }
}

export const LinearInterpolation: Story = {
  args: { labels: DAYS, series: [{ ...moneySeries[0], interpolation: 'linear', markers: 'all' }] }
}

/** Refunds confirmed in the period exceed its sales: the net is really negative. */
export const NegativeNetPeriod: Story = {
  args: {
    labels: DAYS,
    series: [{ id: 'net', label: 'Ventas netas', values: [50000, -120000, 30000, 0, -15000, 80000, 0, 0, 20000, 60000], formatValue: money }]
  }
}

export const RefundsOnly: Story = {
  args: {
    labels: DAYS,
    series: [
      { id: 'net', label: 'Ventas netas', values: REFUNDS.map((value) => -value), color: TREND_COLORS.green, formatValue: money },
      { id: 'refunds', label: 'Devoluciones', values: REFUNDS, color: TREND_COLORS.red, dash: 'dotted', formatValue: money }
    ]
  }
}

export const ZeroSales: Story = {
  args: { labels: DAYS, series: [{ id: 'net', label: 'Ventas netas', values: DAYS.map(() => 0), formatValue: money }] }
}

export const ConstantSeries: Story = {
  args: { labels: DAYS, series: [{ id: 'net', label: 'Ventas netas', values: DAYS.map(() => 125000), formatValue: money }] }
}

export const SinglePoint: Story = {
  args: { labels: ['Hoy'], series: [{ id: 'net', label: 'Ventas netas', values: [96500], formatValue: money }] }
}

export const UnknownData: Story = {
  args: {
    labels: DAYS,
    series: [{ id: 'cogs', label: 'Costo de mercancía', values: DAYS.map(() => null), formatValue: money }]
  }
}

export const GapsInData: Story = {
  args: {
    labels: DAYS,
    series: [{ id: 'net', label: 'Ventas netas', values: [80000, 120000, null, null, 150000, 90000, 'x', 60000, 70000, 110000], formatValue: money }]
  }
}

const TODAY_STATUS: TrendPointStatus[] = DAYS.map((_, index) => (index < 6 ? 'closed' : index === 6 ? 'open' : 'future'))

/** Future intervals are not drawn as zero; the open one is flagged in the tooltip. */
export const OpenPeriod: Story = {
  args: { labels: DAYS, pointStatuses: TODAY_STATUS, series: moneySeries.filter((item) => item.id !== 'refunds') }
}

export const CountScale: Story = {
  args: {
    labels: DAYS,
    series: [{ id: 'orders', label: 'Pedidos', values: ORDERS, color: TREND_COLORS.slate, unit: 'count' }]
  }
}

export const AllSeriesHidden: Story = {
  args: { labels: DAYS, series: moneySeries, hiddenSeriesIds: moneySeries.map((item) => item.id) }
}

export const Empty: Story = { args: { labels: [], series: [] } }

export const Refreshing: Story = { args: { labels: DAYS, series: moneySeries.slice(0, 2), refreshing: true } }

/* ---------- Financial series (unit, loss, gaps, comparison) ---------- */

const PROFIT = [42000, 61000, -18000, null, 75000, 30500, -9000, 52000, 88000, 41000]
const PROFIT_PREVIOUS = [30000, 55000, 12000, 20000, 60000, 41000, 5000, 47000, 70000, 39000]
const MARGIN = [21.4, 24.8, -6.2, null, 27.9, 19.6, -4.1, 22.3, 30.1, 18.7]

const profitSeries: TrendSeries = {
  id: 'gross_profit',
  label: 'Utilidad bruta',
  values: PROFIT,
  previousValues: PROFIT_PREVIOUS,
  unit: 'MONEY',
  negativeIsBad: true,
  missingLabel: 'Sin datos suficientes',
  color: TREND_COLORS.green
}

/** Negative gross profit is a loss: red below a visible zero line, gaps where the cost is unknown. */
export const LossAndGaps: Story = {
  args: { labels: DAYS, series: [profitSeries], maxSeries: 4 }
}

export const Bars: Story = {
  args: { labels: DAYS, series: [{ ...profitSeries, kind: 'bar' }] }
}

export const AreaAndLine: Story = {
  args: {
    labels: DAYS,
    series: [
      { ...profitSeries, kind: 'area' },
      { id: 'revenue', label: 'Ingreso sin impuestos', values: GROSS, unit: 'MONEY', kind: 'line', color: TREND_COLORS.blue, dash: 'dashed' }
    ]
  }
}

/** One scale per chart: percentages get their own chart, with the components of the derived figure in the tooltip. */
export const PercentWithComponents: Story = {
  args: {
    labels: DAYS,
    series: [{
      id: 'gross_margin',
      label: 'Margen bruto',
      values: MARGIN,
      unit: 'PERCENT',
      negativeIsBad: true,
      kind: 'bar',
      missingLabel: 'Sin datos suficientes',
      getComponents: (index) => [
        { id: 'gross_profit', label: 'Utilidad bruta', value: PROFIT[index] === null ? '—' : money(PROFIT[index]) },
        { id: 'revenue_ex_tax', label: 'Ingreso sin impuestos', value: money(GROSS[index]) }
      ]
    }]
  }
}

const WIDTHS = [280, 320, 375, 480, 768, 1024, 1440]

export const ContainerWidths: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {WIDTHS.map((width) => (
        <div key={width} style={{ width, maxWidth: '100%' }}>
          <strong>{width}px</strong>
          <TrendChart labels={DAYS} series={moneySeries.slice(0, 3)} />
        </div>
      ))}
    </div>
  )
}

const CardDemo: React.FC<{ status?: 'ready' | 'loading' | 'error' | 'offline', refreshing?: boolean, density?: 'default' | 'compact', picker?: boolean }> = ({
  status = 'ready',
  refreshing = false,
  density = 'default',
  picker = false
}) => {
  const [hidden, setHidden] = useState<string[]>(['refunds', 'previous'])
  const [mode, setMode] = useState('interval')
  const total = (values: number[]): number => values.reduce((sum, value) => sum + Math.round(value * 100), 0) / 100
  const toggle = (id: string): void =>
    setHidden((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))

  return (
    <MetricTrendCard
      breakdown={{
        rows: [
          { id: 'gross', label: 'Ventas brutas', value: money(total(GROSS)), formula: 'Ventas concluidas después de descuento, antes de devoluciones.' },
          { id: 'refunds', label: 'Devoluciones confirmadas', value: `− ${money(total(REFUNDS))}`, formula: 'Por fecha de confirmación.', tone: 'negative' },
          { id: 'net', label: 'Ventas netas', value: money(total(NET)), formula: 'Brutas − devoluciones confirmadas.', tone: 'total' }
        ]
      }}
      controls={[{
        label: 'Modo',
        value: mode,
        onChange: setMode,
        options: [{ value: 'interval', label: 'Por intervalo' }, { value: 'cumulative', label: 'Acumulado' }]
      }]}
      density={density}
      description='Ventas concluidas por día'
      metricsLayout={picker ? 'picker' : undefined}
      hero={{
        label: 'Ventas netas',
        value: money(total(NET)),
        delta: { text: '+8,4 %', direction: 'up', caption: 'vs. periodo anterior' }
      }}
      metrics={[
        { id: 'gross', label: 'Ventas brutas', value: money(total(GROSS)), color: TREND_COLORS.blue, dash: 'dashed', active: !hidden.includes('gross'), group: 'Ventas', quick: true },
        { id: 'refunds', label: 'Devoluciones', value: money(total(REFUNDS)), color: TREND_COLORS.red, dash: 'dotted', active: !hidden.includes('refunds'), group: 'Ventas', quick: true },
        { id: 'previous', label: 'Periodo anterior', value: money(total(PREVIOUS)), color: TREND_COLORS.muted, dash: 'dashed', active: !hidden.includes('previous'), group: 'Ventas', quick: true },
        { id: 'cogs', label: 'Costo de mercancía', value: '—', selectable: false, hint: 'Sin costo histórico registrado', group: 'Rentabilidad' }
      ]}
      onRetry={() => undefined}
      onToggleMetric={toggle}
      periodLabel='1 – 10 dic 2026'
      refreshing={refreshing}
      status={status}
      title='Tendencia de ventas'
    >
      <TrendChart
        hiddenSeriesIds={hidden}
        labels={DAYS}
        onHiddenSeriesChange={setHidden}
        primarySeriesId='net'
        refreshing={refreshing}
        series={moneySeries}
        showLegend={false}
      />
    </MetricTrendCard>
  )
}

export const Card: Story = { render: () => <CardDemo /> }
/** Dashboard layout: at 320 px inactive shortcuts move into the metric picker. */
export const CardPicker: Story = { render: () => <CardDemo picker /> }
export const CardLoading: Story = { render: () => <CardDemo status='loading' /> }
export const CardRefreshing: Story = { render: () => <CardDemo refreshing /> }
export const CardError: Story = { render: () => <CardDemo status='error' /> }
export const CardOffline: Story = { render: () => <CardDemo status='offline' /> }
/** Phones: chart right after the main figure; indicators and options fold. */
export const CardCompact: Story = {
  render: () => <div style={{ maxWidth: 375 }}><CardDemo density='compact' /></div>
}

/** Changes figures and dates while mounted: the lines travel from what is on screen, even if pressed quickly. */
const TransitionsDemo: React.FC = () => {
  const [step, setStep] = useState(0)
  const days = [DAYS, DAYS.slice(3), DAYS, DAYS.slice(0, 6)][step % 4]
  const from = DAYS.indexOf(days[0])
  const factor = step % 2 === 0 ? 1 : 0.6

  return (
    <div>
      <button onClick={() => { setStep((current) => current + 1) }} type='button'>Cambiar periodo</button>
      <TrendChart
        labels={days}
        pointKeys={days}
        referenceLines={[{ id: 'average', label: 'Promedio', value: 150000 * factor }]}
        series={[{ ...moneySeries[0], values: NET.slice(from, from + days.length).map((value) => value * factor) }]}
      />
    </div>
  )
}

export const Transitions: Story = { render: () => <TransitionsDemo /> }
