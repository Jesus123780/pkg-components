import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { BarChat, HorizontalBarChart, hbcToTrendSeries } from '../../index'
import { MetricTrendCard } from '../MetricTrendCard'
import { TrendChart } from '../TrendChart'
import type { TrendSeries } from '../types'

const LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie']

const money = (value: number): string => `$ ${value.toFixed(2)}`

const SERIES: TrendSeries[] = [
  { id: 'net', label: 'Ventas netas', values: [100, 0, 250.5, -40, 80], unit: 'money', formatValue: money },
  { id: 'gross', label: 'Ventas brutas', values: [120, 0, 300, 10, 80], unit: 'money', dash: 'dashed', formatValue: money },
  { id: 'orders', label: 'Pedidos', values: [3, 0, 7, 1, 2], unit: 'count' }
]

const plot = (): HTMLElement => screen.getByRole('group')
const linePaths = (container: HTMLElement): string[] =>
  Array.from(container.querySelectorAll('path[data-series-id]')).map((path) => path.getAttribute('data-series-id') ?? '')

describe('TrendChart', () => {
  it('draws one line per visible series that shares the primary unit', () => {
    const { container } = render(<TrendChart labels={LABELS} series={SERIES} />)
    // Orders use another unit: never on the money scale.
    expect(linePaths(container).sort()).toEqual(['gross', 'net'])
    expect(screen.getByRole('button', { name: /Pedidos/ })).toHaveAttribute('data-off-scale', 'true')
  })

  it('switches the scale when the primary series has another unit', () => {
    const { container } = render(<TrendChart labels={LABELS} primarySeriesId='orders' series={SERIES} />)
    expect(linePaths(container)).toEqual(['orders'])
  })

  it('toggles series from the legend without touching the data', () => {
    const onChange = jest.fn()
    const { container } = render(<TrendChart labels={LABELS} onHiddenSeriesChange={onChange} series={SERIES} />)
    const gross = screen.getByRole('button', { name: /Ventas brutas/ })
    expect(gross).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(gross)
    expect(onChange).toHaveBeenCalledWith(['gross'])
    expect(gross).toHaveAttribute('aria-pressed', 'false')
    expect(linePaths(container)).toEqual(['net'])

    fireEvent.click(gross)
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(linePaths(container).sort()).toEqual(['gross', 'net'])
  })

  it('honours controlled visibility and `visible: false`', () => {
    const { container, rerender } = render(
      <TrendChart hiddenSeriesIds={['net']} labels={LABELS} series={SERIES} />
    )
    expect(linePaths(container)).toEqual(['gross'])
    rerender(
      <TrendChart hiddenSeriesIds={[]} labels={LABELS} series={[{ ...SERIES[0], visible: false }, SERIES[1]]} />
    )
    expect(linePaths(container)).toEqual(['gross'])
  })

  it('shows a dedicated state when every series is off', () => {
    render(<TrendChart hiddenSeriesIds={['net', 'gross', 'orders']} labels={LABELS} series={SERIES} />)
    expect(screen.getByText('Todas las series están ocultas')).toBeInTheDocument()
    // The legend stays so a series can be turned back on.
    expect(screen.getByRole('button', { name: /Ventas netas/ })).toBeInTheDocument()
  })

  it('shows the empty state without points and never demo data', () => {
    render(<TrendChart emptyTitle='Sin ventas' labels={[]} series={[]} />)
    expect(screen.getByText('Sin ventas')).toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })

  it('separates "no data" from a real zero', () => {
    const { rerender } = render(
      <TrendChart labels={LABELS} series={[{ id: 'net', label: 'Ventas netas', values: [null, null, null, null, null] }]} />
    )
    expect(screen.getByText('Datos no disponibles')).toBeInTheDocument()
    rerender(
      <TrendChart labels={LABELS} series={[{ id: 'net', label: 'Ventas netas', values: [0, 0, 0, 0, 0] }]} />
    )
    expect(screen.queryByText('Datos no disponibles')).not.toBeInTheDocument()
  })

  it('navigates points with the keyboard and lists every visible series in the tooltip', () => {
    const { container } = render(<TrendChart labels={LABELS} series={SERIES} />)
    const group = plot()

    fireEvent.keyDown(group, { key: 'Home' })
    let tooltip = container.querySelector('[role="presentation"]') as HTMLElement
    expect(within(tooltip).getByText('Lun')).toBeInTheDocument()
    expect(within(tooltip).getByText('$ 100.00')).toBeInTheDocument()
    expect(within(tooltip).getByText('$ 120.00')).toBeInTheDocument()
    // Off-scale series are still readable in the tooltip.
    expect(within(tooltip).getByText('3')).toBeInTheDocument()

    fireEvent.keyDown(group, { key: 'ArrowRight' })
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    tooltip = container.querySelector('[role="presentation"]') as HTMLElement
    expect(within(tooltip).getByText('Mié')).toBeInTheDocument()
    expect(within(tooltip).getByText('$ 250.50')).toBeInTheDocument()

    fireEvent.keyDown(group, { key: 'End' })
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    tooltip = container.querySelector('[role="presentation"]') as HTMLElement
    expect(within(tooltip).getByText('Vie')).toBeInTheDocument()

    fireEvent.keyDown(group, { key: 'ArrowLeft' })
    tooltip = container.querySelector('[role="presentation"]') as HTMLElement
    // A real negative is shown as such, not as zero.
    expect(within(tooltip).getByText('$ -40.00')).toBeInTheDocument()

    fireEvent.keyDown(group, { key: 'Escape' })
    expect(container.querySelector('[role="presentation"]')).not.toBeInTheDocument()
  })

  it('announces the active point for assistive technology', () => {
    const { container } = render(<TrendChart labels={LABELS} series={SERIES.slice(0, 1)} />)
    fireEvent.keyDown(plot(), { key: 'Home' })
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Lun. Ventas netas: $ 100.00')
  })

  it('does not plot future points and flags open ones', () => {
    const { container } = render(
      <TrendChart
        labels={LABELS}
        pointStatuses={['closed', 'closed', 'open', 'future', 'future']}
        series={[{ id: 'net', label: 'Ventas netas', values: [10, 20, 5, 0, 0], formatValue: money }]}
      />
    )
    fireEvent.keyDown(plot(), { key: 'End' })
    let tooltip = container.querySelector('[role="presentation"]') as HTMLElement
    expect(within(tooltip).getByText('Sin iniciar')).toBeInTheDocument()
    // A future interval is unknown, not "$ 0.00".
    expect(within(tooltip).getByText('—')).toBeInTheDocument()
    expect(within(tooltip).queryByText('$ 0.00')).not.toBeInTheDocument()

    fireEvent.keyDown(plot(), { key: 'ArrowLeft' })
    fireEvent.keyDown(plot(), { key: 'ArrowLeft' })
    tooltip = container.querySelector('[role="presentation"]') as HTMLElement
    expect(within(tooltip).getByText('En curso')).toBeInTheDocument()
  })

  it('adds extra tooltip rows supplied by the host', () => {
    const { container } = render(
      <TrendChart
        getTooltipRows={(index) => [{ id: 'share', label: 'Participación', value: `${index + 1}0 %` }]}
        labels={LABELS}
        series={SERIES.slice(0, 1)}
      />
    )
    fireEvent.keyDown(plot(), { key: 'Home' })
    const tooltip = container.querySelector('[role="presentation"]') as HTMLElement
    expect(within(tooltip).getByText('Participación')).toBeInTheDocument()
    expect(within(tooltip).getByText('10 %')).toBeInTheDocument()
  })

  it('uses unique SVG ids when several charts are mounted', () => {
    const { container } = render(
      <>
        <TrendChart labels={LABELS} series={SERIES} />
        <TrendChart labels={LABELS} series={SERIES} />
      </>
    )
    const ids = Array.from(container.querySelectorAll('[id]')).map((node) => node.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('measures the plot when it mounts after an empty state', () => {
    const original = HTMLElement.prototype.getBoundingClientRect
    HTMLElement.prototype.getBoundingClientRect = function (): DOMRect {
      return { width: 480, height: 0, top: 0, left: 0, right: 480, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }
    }
    try {
      // First render without points (e.g. while loading): the plot does not exist yet.
      const { container, rerender } = render(<TrendChart labels={[]} series={SERIES} />)
      rerender(<TrendChart labels={LABELS} series={SERIES} />)
      expect(container.querySelector('[role="group"] svg')).toHaveAttribute('width', '480')
    } finally {
      HTMLElement.prototype.getBoundingClientRect = original
    }
  })

  it('never draws a negative coordinate for non-negative data', () => {
    const { container } = render(
      <TrendChart height={200} labels={LABELS} series={[{ id: 'net', label: 'Ventas', values: [0, 0, 90000, 0, 0] }]} />
    )
    const d = container.querySelector('path[data-series-id="net"]')?.getAttribute('d') ?? ''
    const ys = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, index) => index % 2 === 1)
    expect(ys.length).toBeGreaterThan(0)
    // Zero sits at the bottom of the plot (y = 200): nothing may go below it.
    expect(Math.max(...ys)).toBeLessThanOrEqual(200)
  })
})

describe('HorizontalBarChart (backwards compatibility)', () => {
  const data = {
    labels: ['enero', 'febrero', 'marzo'],
    datasets: [{
      label: 'Ventas por meses',
      data: [1200, 0, 3400],
      backgroundColor: ['green'],
      borderColor: ['green'],
      borderWidth: 1
    }]
  }

  it('keeps the { data, options, seriesLabel, color } contract', () => {
    const { container } = render(
      <HorizontalBarChart color='red' data={data} options={{ plugins: {} }} seriesLabel='Ventas' />
    )
    expect(screen.getByRole('group')).toHaveAccessibleName(/Gráfico de Ventas/)
    const line = container.querySelector('path[data-series-id="series-0"]')
    expect(line).toHaveAttribute('stroke', 'red')
    // A single series needs no legend.
    expect(screen.queryByRole('list', { name: 'Series de la gráfica' })).not.toBeInTheDocument()
  })

  it('falls back to the dataset color and label', () => {
    expect(hbcToTrendSeries(data).series[0]).toMatchObject({
      id: 'series-0', label: 'Ventas por meses', color: 'green', values: [1200, 0, 3400]
    })
  })

  it('renders the empty state for missing or legacy-shaped data instead of demo figures', () => {
    const { rerender } = render(<HorizontalBarChart />)
    expect(screen.getByText('No hay datos para mostrar')).toBeInTheDocument()
    rerender(<HorizontalBarChart data={[] as never} />)
    expect(screen.getByText('No hay datos para mostrar')).toBeInTheDocument()
  })

  it('keeps negative values instead of flattening them to zero', () => {
    const { series } = hbcToTrendSeries({ labels: ['a', 'b'], datasets: [{ label: 'Neto', data: [-500, 200] }] })
    expect(series[0].values).toEqual([-500, 200])
  })

  it('draws every dataset as its own series', () => {
    const { container } = render(
      <HorizontalBarChart
        data={{
          labels: ['a', 'b', 'c'],
          datasets: [
            { label: 'Netas', data: [1, 2, 3] },
            { id: 'previous', label: 'Periodo anterior', data: [2, 1, 2], dash: 'dashed' }
          ]
        }}
      />
    )
    expect(linePaths(container).sort()).toEqual(['previous', 'series-0'])
    expect(screen.getByRole('button', { name: /Periodo anterior/ })).toBeInTheDocument()
  })
})

describe('MetricTrendCard', () => {
  const base = { title: 'Tendencia de ventas', periodLabel: 'Hoy' }

  it('lays out hero, selectable metrics and breakdown', () => {
    const onToggle = jest.fn()
    render(
      <MetricTrendCard
        {...base}
        breakdown={{ rows: [{ id: 'net', label: 'Ventas netas', value: '$ 90', formula: 'Brutas − devoluciones' }] }}
        hero={{ label: 'Ventas netas', value: '$ 90', delta: { text: '+12 %', direction: 'up', caption: 'vs. ayer' } }}
        metrics={[
          { id: 'gross', label: 'Ventas brutas', value: '$ 100', active: true },
          { id: 'cogs', label: 'Costo', value: '—', selectable: false, hint: 'Sin costo histórico' }
        ]}
        onToggleMetric={onToggle}
      >
        <div data-testid='chart' />
      </MetricTrendCard>
    )
    expect(screen.getByRole('heading', { name: 'Tendencia de ventas' })).toBeInTheDocument()
    expect(screen.getByText('+12 %')).toBeInTheDocument()
    expect(screen.getByTestId('chart')).toBeInTheDocument()
    const gross = screen.getByRole('button', { name: /Ventas brutas/ })
    expect(gross).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(gross)
    expect(onToggle).toHaveBeenCalledWith('gross')
    // An unavailable indicator is informative, not a toggle.
    expect(screen.queryByRole('button', { name: /Costo/ })).not.toBeInTheDocument()
    expect(screen.getByText('Brutas − devoluciones')).toBeInTheDocument()
  })

  it('renders loading, error and offline states instead of the chart', () => {
    const onRetry = jest.fn()
    const { rerender } = render(<MetricTrendCard {...base} status='loading'><div data-testid='chart' /></MetricTrendCard>)
    expect(screen.getByRole('status', { name: 'Cargando información' })).toBeInTheDocument()
    expect(screen.queryByTestId('chart')).not.toBeInTheDocument()

    rerender(<MetricTrendCard {...base} onRetry={onRetry} status='error'><div data-testid='chart' /></MetricTrendCard>)
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<MetricTrendCard {...base} status='offline'><div data-testid='chart' /></MetricTrendCard>)
    expect(screen.getByText('Sin conexión con el servidor')).toBeInTheDocument()
  })

  it('keeps content while refreshing and exposes segmented controls', () => {
    const onChange = jest.fn()
    render(
      <MetricTrendCard
        {...base}
        controls={[{
          label: 'Modo',
          value: 'interval',
          onChange,
          options: [{ value: 'interval', label: 'Por intervalo' }, { value: 'cumulative', label: 'Acumulado' }]
        }]}
        refreshing
      >
        <div data-testid='chart' />
      </MetricTrendCard>
    )
    expect(screen.getByTestId('chart')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Actualizando información' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Por intervalo' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('radio', { name: 'Acumulado' }))
    expect(onChange).toHaveBeenCalledWith('cumulative')
  })

  it('expands as a dialog and closes with Escape', () => {
    render(<MetricTrendCard {...base}><div /></MetricTrendCard>)
    fireEvent.click(screen.getByRole('button', { name: 'Ampliar gráfica' }))
    expect(screen.getByRole('dialog', { name: 'Tendencia de ventas' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('BarChat', () => {
  const bars = (container: HTMLElement): SVGRectElement[] =>
    Array.from(container.querySelectorAll('rect')).filter((rect) => rect.getAttribute('fill')?.startsWith('url(')) as SVGRectElement[]

  it('hangs negative bars below the zero line instead of flattening them', () => {
    const { container } = render(
      <BarChat data={{ labels: ['a', 'b', 'c'], datasets: [{ label: 'Neto', data: [100, -50, 0] }] }} />
    )
    const [positive, negative, zero] = bars(container)
    const bottomOfPositive = Number(positive.getAttribute('y')) + Number(positive.getAttribute('height'))
    // Both bars meet at the zero line; the negative one starts there and goes down.
    expect(Number(negative.getAttribute('y'))).toBeCloseTo(bottomOfPositive, 5)
    expect(Number(negative.getAttribute('height'))).toBeGreaterThan(0)
    expect(Number(positive.getAttribute('height'))).toBeCloseTo(2 * Number(negative.getAttribute('height')), 5)
    expect(Number(zero.getAttribute('height'))).toBe(0)
  })

  it('keeps the baseline at the bottom for non-negative data and formats the original value', () => {
    const { container } = render(
      <BarChat
        data={{ labels: ['a', 'b'], datasets: [{ label: 'Ventas', data: [40, null] }] }}
        formatValue={(value) => `$ ${value}`}
      />
    )
    const [first, missing] = bars(container)
    // Without negatives the baseline is the bottom of the plot: both bars rest on it.
    expect(Number(first.getAttribute('y')) + Number(first.getAttribute('height'))).toBeCloseTo(Number(missing.getAttribute('y')), 5)
    expect(container.querySelector('svg')).not.toHaveAttribute('preserveAspectRatio')
    expect(Number(missing.getAttribute('height'))).toBe(0)
    expect(screen.getByRole('button', { name: 'a: $ 40' })).toBeInTheDocument()
    // No figure is not zero.
    expect(screen.getByRole('button', { name: 'b: —' })).toBeInTheDocument()
  })

  it('shows the empty state without data', () => {
    render(<BarChat />)
    expect(screen.getByText('No hay datos para mostrar')).toBeInTheDocument()
  })
})
