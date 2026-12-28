import React from 'react'
import { render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { RankingChart } from '../RankingChart'

const widths = (container: HTMLElement): string[] =>
  Array.from(container.querySelectorAll<HTMLElement>('[aria-hidden="true"] > span')).map((bar) => bar.style.width)

describe('RankingChart', () => {
  it('sizes each bar against the largest value and keeps the order received', () => {
    const { container } = render(
      <RankingChart
        ariaLabel='Productos más vendidos'
        items={[
          { label: 'Mosnter', value: 16, detail: '16 unidades' },
          { label: 'meregue', value: 8, detail: '8 unidades' },
          { label: 'yes', value: 0, detail: '0 unidades' }
        ]}
      />
    )
    const rows = within(screen.getByRole('list', { name: 'Productos más vendidos' })).getAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual(['Mosnter16 unidades', 'meregue8 unidades', 'yes0 unidades'])
    expect(widths(container)).toEqual(['100%', '50%', '0%'])
  })

  it('formats the original value when there is no detail and shows the share on request', () => {
    render(
      <RankingChart
        formatValue={(value) => `$ ${value}`}
        items={[{ label: 'Efectivo', value: '750' }, { label: 'Transferencia', value: 250 }]}
        showShare
      />
    )
    expect(screen.getByText('$ 750')).toBeInTheDocument()
    expect(screen.getByText('75 %')).toBeInTheDocument()
    expect(screen.getByText('25 %')).toBeInTheDocument()
  })

  it('draws no bar for a missing figure and never shows it as zero', () => {
    const { container } = render(
      <RankingChart items={[{ label: 'Con dato', value: 4 }, { label: 'Sin dato', value: null }]} />
    )
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(widths(container)).toEqual(['100%', '0%'])
  })

  it('keeps the magnitude of negatives, marks them and hides the share', () => {
    const { container } = render(
      <RankingChart items={[{ label: 'A', value: 100 }, { label: 'B', value: -50 }]} showShare />
    )
    expect(widths(container)).toEqual(['100%', '50%'])
    expect(container.querySelector('[data-negative]')).toBeInTheDocument()
    expect(screen.queryByText(/%/)).not.toBeInTheDocument()
    expect(screen.getByText('-50')).toBeInTheDocument()
  })

  it('adds the position, the icon and the supporting figure without changing the bars', () => {
    const { container, rerender } = render(
      <RankingChart items={[{ label: 'A', value: 4, detail: '$ 40', secondary: '4 ventas' }, { label: 'B', value: 2 }]} numbered />
    )
    expect(screen.getByText('4 ventas')).toBeInTheDocument()
    expect(Array.from(container.querySelectorAll('[data-kind="position"]')).map(node => node.textContent)).toEqual(['1', '2'])
    expect(container.querySelector<HTMLElement>('li:last-child [style*="width"]')?.style.width).toBe('50%')

    rerender(<RankingChart items={[{ label: 'Efectivo', value: 4, icon: 'IconBanknote' }]} />)
    expect(container.querySelector('[data-kind="icon"] svg')).toBeInTheDocument()
  })

  it('shows the empty message without items', () => {
    render(<RankingChart emptyMessage='Sin productos registrados.' items={[]} />)
    expect(screen.getByText('Sin productos registrados.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
