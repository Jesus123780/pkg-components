import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MetricTrendCard, type MetricTrendCardProps } from '../MetricTrendCard'

const props = (overrides: Partial<MetricTrendCardProps> = {}): MetricTrendCardProps => ({
  title: 'Ventas del año',
  hero: { label: 'Ventas netas', value: '$ 5.000,00' },
  metrics: [
    { id: 'net', label: 'Ventas netas', value: '$ 5.000,00', active: true },
    { id: 'gross', label: 'Ventas brutas', value: '$ 5.200,00' },
    { id: 'refunds', label: 'Devoluciones', value: '$ 200,00' }
  ],
  onToggleMetric: jest.fn(),
  controls: [{
    label: 'Tipo de valores',
    value: 'interval',
    onChange: jest.fn(),
    options: [{ value: 'interval', label: 'Por intervalo' }, { value: 'cumulative', label: 'Acumulado' }]
  }],
  children: <div data-testid='chart'>chart</div>,
  ...overrides
})

/** El elemento, o un fallo claro si no existe. */
const must = <T,>(value: T | null): T => {
  if (value === null) throw new Error('No existe el elemento')
  return value
}

describe('MetricTrendCard density', () => {
  it('default: indicadores y controles visibles antes de la gráfica', () => {
    const { container } = render(<MetricTrendCard {...props()} />)
    expect(container.querySelector('details')).toBeNull()
    expect(screen.getByRole('radiogroup', { name: 'Tipo de valores' })).toBeVisible()
    const gross = screen.getByRole('button', { name: /Ventas brutas/ })
    expect(gross.compareDocumentPosition(screen.getByTestId('chart')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('compact: la gráfica sigue a la cifra principal; solo los activos quedan fuera del desplegable', () => {
    const { container } = render(<MetricTrendCard {...props({ density: 'compact' })} />)
    const card = container.querySelector('section')
    expect(card).toHaveAttribute('data-density', 'compact')

    const details = must(container.querySelector('details'))
    expect(details).not.toBeNull()
    expect(details.querySelector('summary')).toHaveTextContent('Indicadores (3)')
    expect(details).not.toHaveAttribute('open')

    // The active indicator (chart legend) stays outside the disclosure, before the chart.
    const activeList = screen.getByRole('list', { name: 'Indicadores en la gráfica' })
    expect(activeList).not.toBeNull()
    expect(details.contains(activeList)).toBe(false)
    expect(activeList.compareDocumentPosition(screen.getByTestId('chart')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    // Inactive indicators and segmented controls live in the disclosure, after the chart.
    const gross = screen.getByRole('button', { name: /Ventas brutas/, hidden: true })
    expect(details.contains(gross)).toBe(true)
    expect(details.contains(screen.getByRole('radiogroup', { name: 'Tipo de valores', hidden: true }))).toBe(true)
    expect(screen.getByTestId('chart').compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('compact: los indicadores del desplegable siguen activando series', () => {
    const onToggleMetric = jest.fn()
    const { container } = render(<MetricTrendCard {...props({ density: 'compact', onToggleMetric })} />)
    const details = must(container.querySelector('details'))
    fireEvent.click(must(details.querySelector('summary')))
    fireEvent.click(screen.getByRole('button', { name: /Devoluciones/, hidden: true }))
    expect(onToggleMetric).toHaveBeenCalledWith('refunds')
  })
})
