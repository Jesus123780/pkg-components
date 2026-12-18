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
  it('muestra la devolución total con venta, importe, método, fecha y responsable', () => {
    render(<FinancialActivityList items={[base]} />)
    expect(screen.getByText('Devolución total realizada')).toBeTruthy()
    expect(screen.getByText('T-12755564')).toBeTruthy()
    expect(screen.getByText('Devuelto').nextElementSibling?.textContent).toMatch(/1\.000,00/)
    expect(screen.getByText('Efectivo')).toBeTruthy()
    expect(screen.getByText('Ana')).toBeTruthy()
    expect(screen.getByText('Fecha').nextElementSibling?.textContent).toMatch(/2026/)
  })

  it('«Ver venta» navega a la venta y marca lo no visto', () => {
    const onOpenSale = jest.fn()
    render(<FinancialActivityList items={[base]} onOpenSale={onOpenSale} unseenIds={new Set([base.id])} />)
    expect(screen.getByText('Nuevo')).toBeTruthy()
    fireEvent.click(screen.getByText('Ver venta'))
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
