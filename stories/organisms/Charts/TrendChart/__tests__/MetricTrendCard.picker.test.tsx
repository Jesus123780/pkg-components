import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { markEscapeConsumed } from '../../../../../utils/overlayStack'
import { MetricTrendCard, type MetricTrendCardMetric } from '../MetricTrendCard'

const metrics: MetricTrendCardMetric[] = [
  { id: 'net', label: 'Ventas netas', value: '$ 10', group: 'Ventas', active: true },
  { id: 'gross', label: 'Ventas brutas', value: '$ 12', group: 'Ventas', active: false, quick: true },
  { id: 'vat', label: 'IVA', value: '$ 2', group: 'Impuestos', active: false }
]

describe('MetricTrendCard picker', () => {
  it('keeps active and quick metrics at hand and the rest behind a disclosure', () => {
    render(<MetricTrendCard metrics={metrics} metricsLayout='picker' onToggleMetric={jest.fn()} title='Tendencia'><div /></MetricTrendCard>)
    const strip = screen.getByRole('list', { name: 'Indicadores en la gráfica' })
    expect(within(strip).getAllByRole('button').map((item) => item.textContent)).toEqual(['Ventas netas$ 10', 'Ventas brutas$ 12'])
    expect(strip.querySelectorAll('li[data-active]')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /IVA/ })).not.toBeInTheDocument()

    const toggle = screen.getByRole('button', { name: 'Todos los indicadores (3)' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /IVA/ })).toBeInTheDocument()
  })

  it('reports the metric under the pointer and leaves the chart mounted when it expands natively', () => {
    const showPopover = jest.fn()
    const mounts = jest.fn()
    const Chart = (): React.ReactElement => { React.useEffect(() => { mounts() }, []); return <div /> }
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const matches = Element.prototype.matches
    Object.assign(HTMLElement.prototype, { showPopover, hidePopover: jest.fn() })
    Element.prototype.matches = function (selector) { return selector === ':popover-open' ? true : matches.call(this, selector) }
    try {
      const onHighlight = jest.fn()
      render(<MetricTrendCard metrics={metrics} metricsLayout='picker' onHighlightMetric={onHighlight} onToggleMetric={jest.fn()} title='Tendencia'><Chart /></MetricTrendCard>)
      fireEvent.mouseEnter(screen.getByRole('button', { name: /Ventas brutas/ }))
      expect(onHighlight).toHaveBeenLastCalledWith('gross')
      fireEvent.click(screen.getByRole('button', { name: 'Ampliar gráfica' }))
      expect(showPopover).toHaveBeenCalledTimes(1)
      expect(screen.getByRole('dialog', { name: 'Tendencia' })).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(mounts).toHaveBeenCalledTimes(1)
    } finally {
      Element.prototype.matches = matches
      delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover
      delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover
    }
  })

  it('spends one Escape on the list inside and the next one on the expanded card, and keeps the page still', () => {
    render(<MetricTrendCard metrics={metrics} metricsLayout='picker' onToggleMetric={jest.fn()} title='Tendencia'><div /></MetricTrendCard>)
    fireEvent.click(screen.getByRole('button', { name: 'Ampliar gráfica' }))
    expect(document.documentElement.style.overflow).toBe('hidden')
    // A list that closes marks the key press (NewSelect, InputDate), here on document as the calendar does.
    document.addEventListener('keydown', markEscapeConsumed, { once: true })
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.documentElement.style.overflow).toBe('')
    expect(screen.getByRole('button', { name: 'Ampliar gráfica' })).toHaveFocus()
  })

  it('says what is being updated without a new row and offers insights, layers and reset', () => {
    const onSelect = jest.fn()
    const onChange = jest.fn()
    render(
      <MetricTrendCard
        description='15 días'
        insights={[{ id: 'best', label: 'Mejor día', value: '$ 9', detail: '18 dic', onSelect }]}
        metrics={metrics}
        metricsLayout='picker'
        periodLabel='Últimos 15 días'
        refreshing
        refreshingLabel='Actualizando a Este mes'
        switches={[{ id: 'average', label: 'Promedio', active: false, onChange }]}
        title='Tendencia'
      >
        <div />
      </MetricTrendCard>
    )
    expect(screen.getByText('Actualizando a Este mes')).toBeInTheDocument()
    expect(screen.queryByText('15 días')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Mejor día/ }))
    expect(onSelect).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Promedio' }))
    expect(onChange).toHaveBeenCalledWith(true)
  })
})
