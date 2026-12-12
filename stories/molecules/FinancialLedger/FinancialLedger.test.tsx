import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { FinancialLedger } from './index'
import { setNumberLocale } from '../../../utils/numberLocale'

it('jerarquiza muted, normal, strong y total, con importes atómicos y signos correctos', () => {
  render(<FinancialLedger label='Resumen' currency='COP' rows={[
    { key: 'a', label: 'Subtotal', value: '72000.00', unit: 'MONEY', effect: 'INFO', emphasis: 'muted' },
    { key: 'b', label: 'Descuento', value: '3600.00', unit: 'MONEY', effect: 'SUBTRACT' },
    { key: 'c', label: 'Propina', value: '6000.00', unit: 'MONEY', effect: 'ADD', emphasis: 'strong' },
    { key: 'd', label: 'Total a pagar', value: '74400.00', unit: 'MONEY', effect: 'TOTAL' },
    { key: 'e', label: 'Sin dato', value: null, unit: 'MONEY', effect: 'INFO' }
  ]} />)
  expect(screen.getByText('Descuento').closest('div')?.querySelector('dd')?.textContent).toMatch(/^− /)
  expect(screen.getByText('Propina').closest('div')?.querySelector('dd')?.textContent).toMatch(/^\+/)
  expect(screen.getByText('Total a pagar').closest('div')).toHaveAttribute('data-emphasis', 'total')
  expect(screen.getByText('Subtotal').closest('div')).toHaveAttribute('data-emphasis', 'muted')
  expect(screen.getByText('No registrado')).toBeVisible()
})

it('un cero real no se confunde con un valor no registrado', () => {
  render(<FinancialLedger currency='COP' rows={[{ key: 'z', label: 'Descuento', value: '0.00', unit: 'MONEY', effect: 'SUBTRACT' }]} />)
  expect(screen.queryByText('No registrado')).not.toBeInTheDocument()
  expect(screen.getByText('Descuento').closest('div')?.querySelector('dd')?.textContent).not.toMatch(/^−/)
})

describe('unidades fraccionarias', () => {
  afterEach(() => setNumberLocale('es-CO'))

  it.each([['es-CO', '2,5'], ['en-US', '2.5']] as const)('%s: COUNT conserva los decimales (2.5 → %s), sin redondear', (locale, expected) => {
    setNumberLocale(locale)
    render(<FinancialLedger rows={[{ key: 'q', label: 'Cantidad', value: '2.5', unit: 'COUNT', effect: 'INFO' }]} />)
    expect(screen.getByText('Cantidad').closest('div')?.querySelector('dd')?.textContent).toBe(expected)
  })
})
