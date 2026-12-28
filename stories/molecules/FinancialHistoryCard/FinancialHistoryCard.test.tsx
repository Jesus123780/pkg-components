import { fireEvent, render, screen, within } from '@testing-library/react'
import React from 'react'

import { type FinancialActivityEntry } from '../FinancialActivityList'
import { FinancialHistoryCard } from './index'

const refund: FinancialActivityEntry = {
  id: 'refund:r1:COMPLETED',
  kind: 'REFUND_COMPLETED',
  scope: 'PARTIAL',
  cancellation: false,
  saleReference: 'T-1',
  amountMinor: '100000',
  methodName: 'Efectivo',
  occurredAt: '2026-11-29T08:49:35.042Z',
  actorName: 'Ana',
  reason: 'Error en caja'
}

describe('FinancialHistoryCard', () => {
  it('muestra el estado vacío y la venta registrada', () => {
    render(<FinancialHistoryCard items={[]} createdAt='2026-11-28T10:00:00Z' />)
    expect(screen.getByRole('heading', { name: 'Historial financiero' })).toBeTruthy()
    expect(screen.getByText('Esta venta no tiene devoluciones ni cancelaciones.')).toBeTruthy()
    expect(screen.getByText('Venta registrada')).toBeTruthy()
  })

  it('lista movimientos con importe, responsable y motivo', () => {
    render(<FinancialHistoryCard items={[refund]} createdAt='2026-11-28T10:00:00Z' />)
    const list = screen.getByRole('list', { name: 'Movimientos financieros' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Devolución parcial realizada')).toBeTruthy()
    expect(screen.getByText(/1\.000,00/)).toBeTruthy()
    expect(screen.getByText('Efectivo · Ana')).toBeTruthy()
    expect(screen.getByText('Error en caja')).toBeTruthy()
    expect(screen.getByText('1 movimiento')).toBeTruthy()
  })

  it('en una venta corregida la devolución interna no se anuncia como del cliente; las demás conservan su texto', () => {
    const total = { ...refund, scope: 'TOTAL' as const }
    const { rerender } = render(<FinancialHistoryCard corrected items={[total, { ...total, id: 'refund:r2:CANCELLED', kind: 'REFUND_REJECTED' }]} />)
    expect(screen.getByText('Revertida por la corrección')).toBeTruthy()
    expect(screen.queryByText(/Devolución total/)).toBeNull()
    expect(screen.getByText('Reembolso rechazado')).toBeTruthy()
    rerender(<FinancialHistoryCard items={[total]} />)
    expect(screen.getByText('Devolución total realizada')).toBeTruthy()
  })

  it('indica carga sin afirmar que no hay movimientos', () => {
    render(<FinancialHistoryCard items={[]} loading />)
    expect(screen.getByRole('status')).toHaveTextContent('Consultando')
    expect(screen.queryByText(/no tiene devoluciones/)).toBeNull()
  })

  it('plegable: arranca cerrada, el encabezado resume y alterna el contenido', () => {
    render(<FinancialHistoryCard collapsible items={[refund]} createdAt='2026-11-28T10:00:00Z' />)
    const toggle = screen.getByRole('button', { name: /Historial financiero/ })
    expect(screen.getByRole('heading', { name: /Historial financiero/ })).toBeTruthy()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveTextContent('1 movimiento')
    const body = document.getElementById(toggle.getAttribute('aria-controls') ?? '')
    expect(body).toHaveAttribute('aria-hidden', 'true')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(body).toHaveAttribute('aria-hidden', 'false')
  })

  it('sin collapsible conserva el comportamiento actual (sin botón)', () => {
    render(<FinancialHistoryCard items={[refund]} />)
    expect(screen.queryByRole('button', { name: /Historial financiero/ })).toBeNull()
  })
})
