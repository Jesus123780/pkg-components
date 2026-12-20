import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { describeFinancialActivity, type FinancialActivityEntry, FinancialActivityList } from './index'

const base: FinancialActivityEntry = {
  id: 'refund:r1:COMPLETED',
  kind: 'REFUND_COMPLETED',
  scope: 'TOTAL',
  cancellation: false,
  saleReference: 'T-12755564',
  amountMinor: '100000',
  methodName: 'Efectivo',
  occurredAt: '2026-11-29T08:49:35.042Z',
  actorName: 'Ana',
  reason: 'Error en caja'
}

describe('FinancialActivityList', () => {
  it('muestra tipo, resultado, venta, importe, método, hora y agrupa por día', () => {
    render(<FinancialActivityList items={[base]} />)
    expect(screen.getByText('Devolución total')).toBeTruthy()
    expect(screen.getByText('Realizada')).toBeTruthy()
    expect(screen.getByText('T-12755564')).toBeTruthy()
    expect(screen.getByText('Devuelto:').nextElementSibling?.textContent).toMatch(/1\.000,00/)
    expect(screen.getByText('Efectivo')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 4 }).textContent).toMatch(/2026/)
    expect(document.querySelector('time')?.getAttribute('dateTime')).toBe(base.occurredAt)
  })

  it('responsable y motivo se revelan con «Detalles»', () => {
    render(<FinancialActivityList items={[base]} />)
    const toggle = screen.getByRole('button', { name: /Detalles/ })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByText('Ana').closest('dl')?.hidden).toBe(true)
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Ana').closest('dl')?.hidden).toBe(false)
    expect(screen.getByText('Error en caja')).toBeTruthy()
  })

  it('agrupa lo de hoy bajo «Hoy» y omite el importe sin cobro', () => {
    render(<FinancialActivityList items={[{ ...base, id: 'x', kind: 'ORDER_CANCELLED_UNPAID', scope: null, occurredAt: new Date().toISOString() }]} />)
    expect(screen.getByRole('heading', { name: 'Hoy' })).toBeTruthy()
    expect(screen.getByText('Sin cobro')).toBeTruthy()
    expect(screen.queryByText(/Importe|Devuelto/)).toBeNull()
  })

  it('estado de carga con esqueletos', () => {
    render(<FinancialActivityList items={[]} loading />)
    expect(screen.getByRole('status', { name: 'Consultando actividad' })).toBeTruthy()
  })

  it('«Ver venta» navega a la venta y marca lo no visto', () => {
    const onOpenSale = jest.fn()
    render(<FinancialActivityList items={[base]} onOpenSale={onOpenSale} unseenIds={new Set([base.id])} />)
    expect(screen.getByText('Nuevo')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ver venta T-12755564' }))
    expect(onOpenSale).toHaveBeenCalledWith('T-12755564')
  })

  it('títulos por tipo: cancelación, parcial, pendiente, rechazada y sin cobro', () => {
    expect(describeFinancialActivity({ ...base, cancellation: true }).title).toBe('Venta cancelada y reembolsada')
    expect(describeFinancialActivity({ ...base, scope: 'PARTIAL' }).title).toBe('Devolución parcial realizada')
    expect(describeFinancialActivity({ ...base, kind: 'REFUND_PENDING', scope: null }).title).toBe('Reembolso pendiente de confirmar')
    expect(describeFinancialActivity({ ...base, kind: 'REFUND_REJECTED', scope: null }).title).toBe('Reembolso rechazado')
    expect(describeFinancialActivity({ ...base, kind: 'ORDER_CANCELLED_UNPAID', scope: null }).title).toBe('Pedido cancelado sin cobro')
  })

  it('estado vacío legible', () => {
    render(<FinancialActivityList items={[]} />)
    expect(screen.getByText('Sin devoluciones ni cancelaciones recientes.')).toBeTruthy()
  })
})
