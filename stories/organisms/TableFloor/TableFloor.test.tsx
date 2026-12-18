import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

import { RESTRICTED_LABEL, TableFloor } from './index'
import type { FloorTableView } from './helpers'

jest.mock('../../molecules/SearchBar', () => ({ SearchBar: () => null }))
jest.mock('../../molecules/Skeleton', () => ({ Skeleton: () => null }))
jest.mock('../../atoms/Icon', () => ({ Icon: () => null }))

const table = (overrides: Partial<FloorTableView>): FloorTableView => ({
  tableId: 't1', tableName: 'Mesa 1', seats: 4, section: 'Salón', tableState: 1, status: 'AVAILABLE', session: null, ...overrides
})

describe('TableFloor', () => {
  it('mesa atendida por otro empleado: ocupada, con aviso y sin importe', () => {
    const onSelect = jest.fn()
    render(<TableFloor tables={[table({ status: 'OCCUPIED', restricted: true })]} onSelect={onSelect} />)
    const card = screen.getByRole('button', { name: new RegExp(`Mesa 1, Ocupada, ${RESTRICTED_LABEL}`) })
    expect(card.textContent).toContain(RESTRICTED_LABEL)
    expect(card.textContent).not.toContain('Lista para atender')
    fireEvent.click(card)
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ restricted: true }))
  })

  it('restricted con sesión visible: el aviso no aplica (se muestra la cuenta)', () => {
    const session = { sessionId: 's1', status: 'OPEN' as const, guests: 2, openedAt: new Date().toISOString(), version: 1, orderCount: 1, itemCount: 1, consumedTotal: '10', paidTotal: '0', pendingTotal: '10' }
    render(<TableFloor tables={[table({ status: 'OCCUPIED', restricted: true, session })]} onSelect={jest.fn()} />)
    const card = screen.getByRole('button', { name: /^Mesa 1, Ocupada, 2 comensales/ })
    expect(card.getAttribute('aria-label')).not.toContain(RESTRICTED_LABEL)
    expect(screen.queryByText(RESTRICTED_LABEL)).toBeNull()
  })

  it('mesa libre sin restricted conserva el texto de siempre', () => {
    render(<TableFloor tables={[table({})]} onSelect={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Mesa 1, Disponible' }).textContent).toContain('Lista para atender')
    expect(screen.queryByText(RESTRICTED_LABEL)).toBeNull()
  })

  it('filtros con StatusTag: tono por estado, conteo y selección', () => {
    render(<TableFloor tables={[table({}), table({ tableId: 't2', tableName: 'Mesa 2', status: 'INACTIVE', tableState: 0 })]} onSelect={jest.fn()} />)
    const inactive = screen.getByRole('radio', { name: /Inactivas/ })
    expect(inactive.querySelector('[data-tone]')?.getAttribute('data-tone')).toBe('expired')
    expect(inactive.textContent).toContain('1')
    expect(screen.getByRole('radio', { name: /Todas/ }).querySelector('[data-tone]')).toBeNull()
    fireEvent.click(inactive)
    expect(inactive.getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('button', { name: 'Mesa 1, Disponible' })).toBeNull()
  })

  it('resumen: valor, barra de ocupación y textos de apoyo', () => {
    const session = { sessionId: 's1', status: 'PAYMENT_PENDING' as const, guests: 3, openedAt: new Date().toISOString(), version: 1, orderCount: 1, itemCount: 1, consumedTotal: '40', paidTotal: '0', pendingTotal: '40' }
    render(<TableFloor tables={[table({ status: 'PAYMENT_PENDING', session }), table({ tableId: 't2', tableName: 'Mesa 2' })]} onSelect={jest.fn()} />)
    const summary = screen.getByText('Ocupación').closest('dl') as HTMLElement
    expect(summary.textContent).toContain('50%')
    expect(summary.textContent).toContain('1 de 2 activas')
    expect(summary.textContent).toContain('1 disponible')
    expect(summary.textContent).toContain('en 1 mesa')
    expect(summary.textContent).not.toContain('Sin cuentas pendientes')
  })

  it('estado con StatusTag: tono por estado', () => {
    render(<TableFloor tables={[table({}), table({ tableId: 't2', tableName: 'Mesa 2', status: 'INACTIVE', tableState: 0 })]} onSelect={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Mesa 1, Disponible' }).querySelector('[data-tone]')?.getAttribute('data-tone')).toBe('success')
    expect(screen.getByRole('button', { name: 'Mesa 2, Inactiva' }).querySelector('[data-tone]')?.getAttribute('data-tone')).toBe('expired')
  })
})

describe('TableFloor — mesas unificadas', () => {
  const session = {
    sessionId: 's1',
    status: 'OPEN' as const,
    guests: 6,
    openedAt: new Date().toISOString(),
    version: 3,
    orderCount: 2,
    itemCount: 3,
    consumedTotal: '45000',
    paidTotal: '0',
    pendingTotal: '45000'
  }

  it('una mesa unida muestra a qué mesa pertenece y no repite el saldo del grupo', () => {
    render(<TableFloor tables={[
      table({ status: 'OCCUPIED', session }),
      table({ tableId: 't4', tableName: 'Mesa 4', status: 'OCCUPIED', session, linkedTo: { tableId: 't1', tableName: 'Mesa 1' } })
    ]} onSelect={jest.fn()} />)
    const joined = screen.getByRole('button', { name: /Mesa 4, Ocupada, unida a Mesa 1/ })
    expect(joined.textContent).toContain('Unida a Mesa 1')
    expect(joined.getAttribute('aria-label')).not.toContain('saldo')
    expect(screen.getByRole('button', { name: /^Mesa 1, Ocupada, 6 comensales/ })).toBeTruthy()
  })
})
