import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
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
  expect(screen.getAllByText('Importe cobrado')[0]).toBeVisible()
  // Sin badge «Ajuste»: el redondeo es una fila del desglose con ayuda accesible.
  expect(screen.queryByText('Ajuste')).not.toBeInTheDocument()
  expect(screen.getByRole('img', { name: /no un descuento ni una devolución/ })).toBeInTheDocument()
  // El detalle técnico (cuenta) pasa a la trazabilidad, plegada.
  expect(screen.getByText('Redondeo a cuenta 5395')).toBeInTheDocument()
  expect(screen.getByText('Menor valor cobrado en efectivo')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(container.querySelector('[data-kind="adjustment"] dd')?.textContent).toMatch(/^−/)
})

it('oculta el redondeo cuando es cero y no muestra recibido si no viene en el contrato', () => {
  render(<PaymentBreakdown {...base} saleTotal='100.00' collected='100.00' rounding={{ amount: '0.00' }} />)
  expect(screen.queryByText('Ajuste por redondeo')).not.toBeInTheDocument()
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
  expect(screen.queryByText('Ajuste por redondeo')).not.toBeInTheDocument()
  rerender(<PaymentBreakdown {...base} rounding={{ amount: '-6.74' }} />)
  expect(screen.getByText('Ajuste por redondeo')).toBeVisible()
})

it('un ajuste sin importe válido se muestra como "No registrado", no se oculta', () => {
  const { container } = render(<PaymentBreakdown {...base} rounding={{ amount: null }} />)
  expect(screen.getByText('Ajuste por redondeo')).toBeVisible()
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

it('plegable: arranca cerrado con método e importe en el encabezado y alterna el detalle', () => {
  render(<PaymentBreakdown {...base} collapsible />)
  const toggle = screen.getByRole('button', { name: /Método de pago/ })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(toggle).toHaveTextContent('Efectivo')
  expect(toggle).toHaveTextContent(/187\.300,00/)
  const body = document.getElementById(toggle.getAttribute('aria-controls') ?? '')
  expect(body).toHaveAttribute('aria-hidden', 'true')
  expect(body).toHaveAttribute('inert')
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(body).toHaveAttribute('aria-hidden', 'false')
  expect(body).not.toHaveAttribute('inert')
})

it('sin collapsible conserva el encabezado fijo (sin botón)', () => {
  render(<PaymentBreakdown {...base} />)
  expect(screen.queryByRole('button', { name: /Método de pago/ })).toBeNull()
})

it('desglose en orden: total, ajuste, importe cobrado y cambio; ajuste positivo con signo +', () => {
  const { container } = render(<PaymentBreakdown {...base} saleTotal='100.00' collected='100.50' rounding={{ amount: '0.50' }} change={{ applies: true, amount: '0.00' }} />)
  const labels = Array.from(container.querySelectorAll('dl dt')).map(node => node.textContent)
  expect(labels.slice(0, 4)).toEqual(['Total de la venta', 'Ajuste por redondeo', 'Importe cobrado', 'Cambio entregado'])
  expect(container.querySelector('[data-kind="adjustment"] dd')?.textContent).toMatch(/^\+\u00a0/)
  expect(screen.getByText('Mayor valor cobrado en efectivo')).toBeInTheDocument()
})

it('sin redondeo no repite el importe cobrado en el desglose', () => {
  const { container } = render(<PaymentBreakdown {...base} saleTotal='100.00' collected='100.00' />)
  expect(container.querySelector('[data-kind="result"]')).toBeNull()
})

it.each(['', 'abc', '1,5'])('ajuste con importe no decimal (%s): "No registrado", sin signo ni naturaleza', value => {
  const { container } = render(<PaymentBreakdown {...base} rounding={{ amount: value }} />)
  expect(screen.getByText('Ajuste por redondeo')).toBeVisible()
  const dd = container.querySelector('[data-kind="adjustment"] dd')
  expect(dd?.textContent).toBe('No registrado')
  expect(dd).not.toHaveAttribute('data-sign')
  expect(container.textContent).not.toMatch(/\+/)
  expect(screen.queryByText(/Mayor valor|Menor valor/)).not.toBeInTheDocument()
  expect(screen.queryByText('Valor del ajuste')).not.toBeInTheDocument()
})

it('ajuste válido marca la dirección en data-sign', () => {
  const { container, rerender } = render(<PaymentBreakdown {...base} rounding={{ amount: '-6.74' }} />)
  expect(container.querySelector('[data-kind="adjustment"] dd')).toHaveAttribute('data-sign', 'deduction')
  rerender(<PaymentBreakdown {...base} rounding={{ amount: '0.50' }} />)
  expect(container.querySelector('[data-kind="adjustment"] dd')).toHaveAttribute('data-sign', 'additional')
})

it('plegable sin importe cobrado: el encabezado dice "No registrado"', () => {
  render(<PaymentBreakdown {...base} collected={null} collapsible />)
  expect(screen.getByRole('button', { name: /Método de pago/ })).toHaveTextContent('No registrado')
})
