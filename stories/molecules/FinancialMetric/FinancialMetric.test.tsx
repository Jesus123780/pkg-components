import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { FinancialMetricCard, FinancialMetricGroup } from './index'

describe('FinancialMetricCard', () => {
  it('muestra concepto, importe y explicación sin acceso por defecto', () => {
    render(<FinancialMetricCard description='Sin saldos pendientes' label='Por pagar' value='$ 0' />)
    expect(screen.getByRole('article', { name: 'Por pagar' })).toHaveAttribute('data-tone', 'neutral')
    expect(screen.getByText('$ 0')).toHaveAttribute('title', '$ 0')
    expect(screen.getByText('Sin saldos pendientes')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('muestra el contenido visual del importe y conserva value como título', () => {
    render(<FinancialMetricCard label='Por pagar' value='$ 1.200' valueContent={<span data-testid='counter'>animado</span>} />)
    const counter = screen.getByTestId('counter')
    expect(counter.parentElement).toHaveAttribute('title', '$ 1.200')
    expect(screen.queryByText('$ 1.200')).toBeNull()
  })

  it('declara tamaño y tono para el estilo; por defecto md y neutral', () => {
    const { rerender } = render(<FinancialMetricCard label='Por pagar' value='$ 1' />)
    expect(screen.getByRole('article')).toHaveAttribute('data-size', 'md')
    rerender(<FinancialMetricCard label='Anticipos' size='lg' tone='info' value='$ 1' />)
    expect(screen.getByRole('article')).toHaveAttribute('data-size', 'lg')
    expect(screen.getByRole('article')).toHaveAttribute('data-tone', 'info')
  })

  it('expone cómo se calcula en un botón con tooltip', () => {
    render(<FinancialMetricCard info='Total − pagos − notas crédito' label='Por pagar' value='$ 10' />)
    const trigger = screen.getByRole('button', { name: 'Cómo se calcula: Por pagar' })
    expect(screen.queryByRole('tooltip')).toBeNull()
    fireEvent.focus(trigger)
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip).toHaveTextContent('Total − pagos − notas crédito')
    expect(trigger.getAttribute('aria-describedby')).toContain(tooltip.id)
  })

  it('convierte la tarjeta en un acceso descrito por su concepto e importe', () => {
    const onClick = jest.fn()
    render(<FinancialMetricCard action={{ label: 'Ver 2 vencidas', onClick, pressed: false }} label='Vencido' tone='danger' value='$ 1.200' />)
    const button = screen.getByRole('button', { name: 'Ver 2 vencidas' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button).toHaveAccessibleDescription('Vencido $ 1.200')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('article')).toHaveAttribute('data-interactive', 'true')
  })

  it('marca el filtro activo y omite aria-pressed en accesos de navegación', () => {
    const { rerender } = render(<FinancialMetricCard action={{ label: 'Quitar filtro', onClick: jest.fn(), pressed: true }} label='Vencido' value='$ 1' />)
    expect(screen.getByRole('button', { name: 'Quitar filtro' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('article')).toHaveAttribute('data-pressed', 'true')
    rerender(<FinancialMetricCard action={{ label: 'Ver tendencia', onClick: jest.fn() }} label='Compras' value='$ 1' />)
    expect(screen.getByRole('button', { name: 'Ver tendencia' })).not.toHaveAttribute('aria-pressed')
    expect(screen.getByRole('article')).not.toHaveAttribute('data-pressed')
  })

  it('en carga oculta importe y acceso', () => {
    render(<FinancialMetricCard action={{ label: 'Ver', onClick: jest.fn() }} label='Por pagar' loading value='$ 5' />)
    expect(screen.getByRole('article')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('$ 5')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ver' })).toBeNull()
  })

  it('muestra la comparación con su dirección', () => {
    render(<FinancialMetricCard label='Compras netas' trend={{ direction: 'up', label: '+12 % vs. periodo anterior' }} value='$ 1' />)
    expect(screen.getByText('+12 % vs. periodo anterior')).toHaveAttribute('data-direction', 'up')
  })
})

describe('FinancialMetricGroup', () => {
  it('nombra la sección con su título y declara el alcance', () => {
    render(<FinancialMetricGroup kind='balance' scope='Corte: hoy' title='Saldos a hoy'><span>hijo</span></FinancialMetricGroup>)
    const region = screen.getByRole('region', { name: 'Saldos a hoy' })
    expect(region).toHaveAttribute('data-kind', 'balance')
    expect(screen.getByText('Corte: hoy')).toBeInTheDocument()
  })
})
