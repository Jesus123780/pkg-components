import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'

import { type SessionItemView, TableSessionPanel, type TableSessionPanelProps } from './index'

jest.mock('../../molecules/Side', () => ({ LateralModal: ({ open, children }: { open: boolean, children: React.ReactNode }) => open ? <div>{children}</div> : null }))
jest.mock('../../atoms/Icon', () => ({ Icon: () => null }))

const item = (itemId: string, productName: string, quantity: number, lineTotal: string): SessionItemView => ({
  itemId, orderNumber: 1, productName, quantity, unitPrice: lineTotal, lineTotal, extras: [], status: 'ACTIVE' as const, addedAt: '2026-11-30T10:00:00.000Z'
})

/** Form that holds a control (to submit it even when its button is disabled). */
const formOf = (element: HTMLElement): HTMLFormElement => {
  const form = element.closest('form')
  if (form === null) { throw new Error('sin formulario') }

  return form
}

const props = (overrides: Partial<TableSessionPanelProps> = {}): TableSessionPanelProps => ({
  open: true,
  onClose: jest.fn(),
  table: { tableId: 't1', tableName: 'Mesa 1', tableState: 1, status: 'OCCUPIED', session: null },
  session: {
    sessionId: 's1',
    status: 'OPEN',
    guests: 2,
    version: 3,
    openedAt: '2026-11-30T10:00:00.000Z',
    openedBy: 'u1',
    assignedTo: 'u1',
    orderCount: 1,
    itemCount: 2,
    consumedTotal: '30000',
    paidTotal: '0',
    pendingTotal: '30000',
    items: [item('i1', 'Hamburguesa', 1, '20000'), item('i2', 'Gaseosa', 2, '10000')]
  },
  freeTables: [],
  can: { open: true, update: true, cancel: true, approve: false, charge: true },
  onOpenSession: jest.fn(),
  onAddProducts: jest.fn(),
  onRequestBill: jest.fn(),
  onReopen: jest.fn(),
  onCharge: jest.fn(),
  onTransfer: jest.fn(),
  onCancel: jest.fn(),
  onVoidItem: jest.fn(),
  onUpdateGuests: jest.fn(),
  joinCandidates: [
    { tableId: 't2', tableName: 'Mesa 2', occupied: true, pendingTotal: '15000' },
    { tableId: 't4', tableName: 'Mesa 4', occupied: false }
  ],
  onJoinTables: jest.fn(),
  onUnlinkTable: jest.fn(),
  onMoveItems: jest.fn(),
  ...overrides
})

describe('TableSessionPanel — unificar mesas', () => {
  it('une las mesas elegidas y explica antes qué cuentas se fusionan y por cuánto', () => {
    const p = props()
    render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unir mesas' }))
    expect(screen.getByRole('button', { name: 'Unificar' }).hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 4/ }))
    expect(screen.getByText(/Las mesas libres quedan ocupadas/)).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 2/ }))
    expect(screen.getByText(/Se une 1 cuenta/).textContent).toContain('sus productos y reservas pasan a esta cuenta')
    fireEvent.click(screen.getByRole('button', { name: 'Unificar' }))
    expect(p.onJoinTables).toHaveBeenCalledWith(['t4', 't2'])
  })

  it('si la cuenta ya pidió la cuenta, avisa que la precuenta deja de valer', () => {
    const base = props()
    if (base.session === null || base.session === undefined) { throw new Error('sin cuenta') }
    render(<TableSessionPanel {...base} session={{ ...base.session, status: 'PAYMENT_PENDING' }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unir mesas' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 2/ }))
    expect(screen.getByText(/La precuenta impresa deja de ser válida/)).toBeTruthy()
  })

  it('muestra las mesas del grupo y permite separar solo las unidas, no la principal', () => {
    const p = props({ groupTables: [{ tableId: 't1', tableName: 'Mesa 1' }, { tableId: 't4', tableName: 'Mesa 4' }] })
    render(<TableSessionPanel {...p} />)
    expect(screen.getByRole('group', { name: 'Mesas unificadas' }).textContent).toContain('Mesa 1')
    expect(screen.queryByRole('button', { name: 'Quitar Mesa 1 del grupo' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Mesa 4 del grupo' }))
    expect(p.onUnlinkTable).toHaveBeenCalledWith('t4')
  })

  it('separa productos elegidos hacia otra mesa', () => {
    const p = props()
    render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mover productos' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Gaseosa/ }))
    fireEvent.change(screen.getByLabelText('Mesa destino de los productos'), { target: { value: 't4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Mover' }))
    expect(p.onMoveItems).toHaveBeenCalledWith(['i2'], 't4')
  })

  it('sin permiso de actualizar o sin manejadores no aparecen las herramientas', () => {
    const { rerender } = render(<TableSessionPanel {...props({ can: { open: true, update: false, cancel: false, approve: false, charge: false } })} />)
    expect(screen.queryByRole('button', { name: 'Unir mesas' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Mover productos' })).toBeNull()
    rerender(<TableSessionPanel {...props({ onJoinTables: undefined, onMoveItems: undefined })} />)
    expect(screen.queryByRole('button', { name: 'Unir mesas' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Mover productos' })).toBeNull()
  })

  it('no envía mesas que dejaron de ser candidatas mientras el formulario estaba abierto', () => {
    const p = props()
    const { rerender } = render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unir mesas' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 2/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 4/ }))
    rerender(<TableSessionPanel {...p} joinCandidates={[{ tableId: 't4', tableName: 'Mesa 4', occupied: false }]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unificar' }))
    expect(p.onJoinTables).toHaveBeenCalledWith(['t4'])
  })

  it('si una mesa marcada cambia de libre a con cuenta antes de confirmar, avisa y no la une', () => {
    const p = props()
    const { rerender } = render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unir mesas' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 4/ }))
    rerender(<TableSessionPanel {...p} joinCandidates={[{ tableId: 't2', tableName: 'Mesa 2', occupied: true, pendingTotal: '15000' }, { tableId: 't4', tableName: 'Mesa 4', occupied: true, pendingTotal: '5000' }]} />)
    expect(screen.getByRole('alert').textContent).toBe('La Mesa 4 cambió de estado; revisa la selección.')
    expect(screen.getByRole('button', { name: 'Unificar' }).hasAttribute('disabled')).toBe(true)
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Unificar' })))
    expect(p.onJoinTables).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 4/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 4/ }))
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Unificar' }))
    expect(p.onJoinTables).toHaveBeenCalledWith(['t4'])
  })

  it('si la mesa destino de Separar desaparece, vuelve a pedirla y no mueve', () => {
    const p = props()
    const { rerender } = render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mover productos' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Gaseosa/ }))
    fireEvent.change(screen.getByLabelText('Mesa destino de los productos'), { target: { value: 't4' } })
    rerender(<TableSessionPanel {...p} joinCandidates={[{ tableId: 't2', tableName: 'Mesa 2', occupied: true, pendingTotal: '15000' }]} />)
    expect(screen.getByLabelText('Mesa destino de los productos')).toHaveProperty('value', '')
    expect(screen.getByRole('button', { name: 'Mover' }).hasAttribute('disabled')).toBe(true)
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Mover' })))
    expect(p.onMoveItems).not.toHaveBeenCalled()
  })

  it('si la mesa destino cambia de estado antes de mover, avisa, pide reelegirla y no mueve', () => {
    const p = props()
    const { rerender } = render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mover productos' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Gaseosa/ }))
    fireEvent.change(screen.getByLabelText('Mesa destino de los productos'), { target: { value: 't4' } })
    rerender(<TableSessionPanel {...p} joinCandidates={[{ tableId: 't2', tableName: 'Mesa 2', occupied: true, pendingTotal: '15000' }, { tableId: 't4', tableName: 'Mesa 4', occupied: true }]} />)
    expect(screen.getByRole('alert').textContent).toBe('La Mesa 4 cambió de estado; revisa la selección.')
    expect(screen.getByLabelText('Mesa destino de los productos')).toHaveProperty('value', '')
    expect(screen.getByRole('button', { name: 'Mover' }).hasAttribute('disabled')).toBe(true)
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Mover' })))
    expect(p.onMoveItems).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Mesa destino de los productos'), { target: { value: 't4' } })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('option', { name: 'Mesa 4 (con cuenta)' })).toHaveProperty('selected', true)
    fireEvent.click(screen.getByRole('button', { name: 'Mover' }))
    expect(p.onMoveItems).toHaveBeenCalledWith(['i2'], 't4')
  })

  it('solo mueve productos que siguen activos', () => {
    const p = props()
    const session = p.session
    if (session === null) { throw new Error('sin cuenta') }
    const { rerender } = render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mover productos' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Hamburguesa/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Gaseosa/ }))
    fireEvent.change(screen.getByLabelText('Mesa destino de los productos'), { target: { value: 't4' } })
    rerender(<TableSessionPanel {...p} session={{ ...session, items: [{ ...session.items[0], status: 'VOID' }, session.items[1]] }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mover' }))
    expect(p.onMoveItems).toHaveBeenCalledWith(['i2'], 't4')
  })

  it('muestra el destino que ya está unido a otra cuenta', () => {
    render(<TableSessionPanel {...props({ moveTargets: [{ tableId: 't6', tableName: 'Mesa 6', occupied: true, linkedTo: { tableId: 't9', tableName: 'Mesa 9' } }, { tableId: 't4', tableName: 'Mesa 4', occupied: false }] })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mover productos' }))
    expect(screen.getByRole('option', { name: 'Mesa 6 → cuenta de Mesa 9' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Mesa 4 (libre)' })).toBeTruthy()
  })

  it('no traslada ni asigna a un destino que ya no se ofrece', () => {
    const p = props({ freeTables: [{ tableId: 't5', tableName: 'Mesa 5' }], assignees: [{ userId: 'u1', name: 'Ana' }, { userId: 'u2', name: 'Luis' }, { userId: 'u3', name: 'Eva' }], onAssign: jest.fn() })
    const { rerender } = render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: /Trasladar/ }))
    fireEvent.change(screen.getByLabelText('Mesa destino'), { target: { value: 't5' } })
    rerender(<TableSessionPanel {...p} freeTables={[]} />)
    fireEvent.submit(formOf(screen.getByLabelText('Mesa destino')))
    expect(p.onTransfer).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Asignar' }))
    fireEvent.change(screen.getByLabelText('Nuevo responsable'), { target: { value: 'u2' } })
    rerender(<TableSessionPanel {...p} freeTables={[]} assignees={[{ userId: 'u1', name: 'Ana' }, { userId: 'u3', name: 'Eva' }]} />)
    fireEvent.submit(formOf(screen.getByLabelText('Nuevo responsable')))
    expect(p.onAssign).not.toHaveBeenCalled()
  })

  it('en el historial una cuenta unida a otra no figura como cancelada', () => {
    render(<TableSessionPanel {...props({ session: null, table: { tableId: 't1', tableName: 'Mesa 1', tableState: 1, status: 'AVAILABLE', session: null }, history: [{ sessionId: 'h1', status: 'MERGED', openedAt: '2026-11-30T10:00:00.000Z' }, { sessionId: 'h2', status: 'CANCELLED', openedAt: '2026-11-30T09:00:00.000Z' }] })} />)
    expect(screen.getByText('Unida a otra cuenta')).toBeTruthy()
    expect(screen.getAllByText('Cancelada')).toHaveLength(1)
  })

  it('el formulario sigue abierto (con la selección) si la acción falla y se cierra si sale bien', async () => {
    let finish: (ok: boolean) => void = () => undefined
    const onJoinTables = jest.fn(() => new Promise<boolean>(resolve => { finish = resolve }))
    render(<TableSessionPanel {...props({ onJoinTables })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unir mesas' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 4/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Unificar' }))
    await act(async () => { finish(false) })
    expect(screen.getByRole('checkbox', { name: /Mesa 4/ })).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Unificar' }))
    await act(async () => { finish(true) })
    expect(screen.queryByRole('button', { name: 'Unificar' })).toBeNull()
  })

  it('si la acción se rechaza, el formulario sigue abierto y el rechazo no queda sin manejar', async () => {
    const unhandled = jest.fn()
    process.on('unhandledRejection', unhandled)
    try {
      const onJoinTables = jest.fn(async () => { throw new Error('Sin conexión') })
      render(<TableSessionPanel {...props({ onJoinTables })} />)
      fireEvent.click(screen.getByRole('button', { name: 'Unir mesas' }))
      fireEvent.click(screen.getByRole('checkbox', { name: /Mesa 4/ }))
      fireEvent.click(screen.getByRole('button', { name: 'Unificar' }))
      await act(async () => { await new Promise(resolve => { setTimeout(resolve, 0) }) })
      expect(screen.getByRole('checkbox', { name: /Mesa 4/ })).toBeChecked()
      expect(unhandled).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', unhandled)
    }
  })

  it('accesibilidad: foco en la primera opción, resumen anunciado y foco a las herramientas al quitar una mesa', () => {
    const p = props({ groupTables: [{ tableId: 't1', tableName: 'Mesa 1' }, { tableId: 't4', tableName: 'Mesa 4' }] })
    render(<TableSessionPanel {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unir mesas' }))
    expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: /Mesa 2/ }))
    const hint = screen.getByText(/Las mesas libres quedan ocupadas|Se une/)
    expect(hint.getAttribute('aria-live')).toBe('polite')
    expect(screen.getByRole('button', { name: 'Unificar' }).getAttribute('aria-describedby')).toBe(hint.id)
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Mesa 4 del grupo' }))
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Herramientas de la cuenta' }))
  })
})
