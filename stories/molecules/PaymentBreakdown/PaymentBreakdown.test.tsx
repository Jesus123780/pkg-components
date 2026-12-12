import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { PaymentBreakdown } from './index'
import { setNumberLocale } from '../../../utils/numberLocale'

const base = {
  methodName: 'Efectivo',
  kind: 'cash' as const,
  currency: 'COP',
  saleTotal: '187306.74',
  collected: '187300.00'
}

beforeAll(() => setNumberLocale('es-CO'))

it('muestra el importe cobrado como cifra principal y el redondeo como ajuste, sin alerta', () => {
  const { container } = render(<PaymentBreakdown {...base} rounding={{ amount: '-6.74', note: 'Redondeo a cuenta 5395' }} change={{ applies: true, amount: '0.00' }} />)
  expect(screen.getByText('Importe cobrado')).toBeVisible()
  expect(screen.getByText('Ajuste')).toBeVisible()
  expect(screen.getByText('Redondeo a cuenta 5395')).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(container.querySelector('[data-kind="adjustment"] dd')?.textContent).toMatch(/^−/)
})

it('oculta el redondeo cuando es cero y no muestra recibido si no viene en el contrato', () => {
  render(<PaymentBreakdown {...base} saleTotal='100.00' collected='100.00' rounding={{ amount: '0.00' }} />)
  expect(screen.queryByText('Redondeo de efectivo')).not.toBeInTheDocument()
  expect(screen.queryByText('Importe recibido')).not.toBeInTheDocument()
})

it('distingue importe recibido no registrado de cero real', () => {
  render(<PaymentBreakdown {...base} received={null} />)
  expect(screen.getByText('Importe recibido')).toBeVisible()
  expect(screen.getByText('No registrado')).toBeVisible()
})

it('cambio no aplicable en medios no efectivo, y no registrado cuando falta el dato', () => {
  const { rerender } = render(<PaymentBreakdown {...base} kind='card' methodName='Tarjeta' change={{ applies: false, amount: null }} />)
  expect(screen.getByText('No aplica')).toBeVisible()
  rerender(<PaymentBreakdown {...base} change={{ applies: true, amount: null, reviewRequired: true }} />)
  expect(screen.getByText('No registrado')).toBeVisible()
  expect(screen.getByText('Revisar')).toBeVisible()
})

it.each(['0.00', '-0', '-0.00'])('ceros del ajuste (%s) se ocultan; no cero se muestra', value => {
  const { rerender } = render(<PaymentBreakdown {...base} rounding={{ amount: value }} />)
  expect(screen.queryByText('Redondeo de efectivo')).not.toBeInTheDocument()
  rerender(<PaymentBreakdown {...base} rounding={{ amount: '-6.74' }} />)
  expect(screen.getByText('Redondeo de efectivo')).toBeVisible()
})

it('un ajuste sin importe válido se muestra como "No registrado", no se oculta', () => {
  const { container } = render(<PaymentBreakdown {...base} rounding={{ amount: null }} />)
  expect(screen.getByText('Redondeo de efectivo')).toBeVisible()
  expect(container.querySelector('[data-kind="adjustment"] dd')?.textContent).toBe('No registrado')
})

it('pago mixto: distribuye por método y trazabilidad colapsada', () => {
  const { container } = render(<PaymentBreakdown {...base} kind='mixed' methodName='Mixto' lines={[
    { key: 'c', label: 'Efectivo', amount: '50000.00' },
    { key: 't', label: 'Tarjeta', amount: '137300.00' }
  ]} trace={{ reference: 'PAY-1', account: '5395', reconciliationRef: null }} />)
  expect(container.querySelector('dl[aria-label="Distribución por método de pago"]')).toBeInTheDocument()
  expect(screen.getByText('Tarjeta')).toBeVisible()
  const details = container.querySelector('details')
  expect(details).not.toHaveAttribute('open')
  expect(screen.getByText('Referencia de pago')).toBeInTheDocument()
  expect(screen.queryByText('Conciliación')).not.toBeInTheDocument()
})

it('sin importe cobrado muestra "No registrado", nunca cero', () => {
  render(<PaymentBreakdown {...base} collected={null} />)
  expect(screen.getByText('No registrado')).toBeVisible()
})
