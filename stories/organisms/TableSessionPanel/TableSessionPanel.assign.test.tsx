import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

import { TableSessionPanel, type TableSessionPanelProps } from './index'

jest.mock('../../molecules/Side', () => ({ LateralModal: ({ open, children }: { open: boolean, children: React.ReactNode }) => open ? <div>{children}</div> : null }))
jest.mock('../../atoms/Icon', () => ({ Icon: () => null }))

const props = (overrides: Partial<TableSessionPanelProps> = {}): TableSessionPanelProps => ({
  open: true,
  onClose: jest.fn(),
  table: { tableId: 't1', tableName: 'Mesa 1', tableState: 1, status: 'OCCUPIED', session: null },
  session: {
    sessionId: 's1',
    status: 'OPEN',
    guests: 2,
    version: 1,
    openedAt: '2026-11-30T10:00:00.000Z',
    openedBy: 'u1',
    assignedTo: 'u1',
    orderCount: 0,
    itemCount: 0,
    consumedTotal: '0',
    paidTotal: '0',
    pendingTotal: '0',
    items: []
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
  assignees: [{ userId: 'u1', name: 'Ana' }, { userId: 'u2', name: 'Beto' }],
  onAssign: jest.fn(),
  ...overrides
})

describe('TableSessionPanel — asignar responsable', () => {
  it('muestra quién atiende y reasigna a otro miembro (sin ofrecer al actual)', () => {
    const p = props()
    render(<TableSessionPanel {...p} />)
    expect(screen.getByLabelText('Responsable de la cuenta').textContent).toContain('Atiende: Ana')
    fireEvent.click(screen.getByRole('button', { name: 'Asignar' }))
    const select = screen.getByLabelText('Nuevo responsable')
    expect(Array.from((select as HTMLSelectElement).options).map(option => option.value)).toEqual(['', 'u2'])
    fireEvent.change(select, { target: { value: 'u2' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Asignar' }).at(-1)!)
    expect(p.onAssign).toHaveBeenCalledWith('u2')
  })

  it('sin permiso de actualizar o sin onAssign no aparece "Asignar"', () => {
    const { rerender } = render(<TableSessionPanel {...props({ can: { open: true, update: false, cancel: false, approve: false, charge: false } })} />)
    expect(screen.queryByRole('button', { name: 'Asignar' })).toBeNull()
    rerender(<TableSessionPanel {...props({ onAssign: undefined })} />)
    expect(screen.queryByRole('button', { name: 'Asignar' })).toBeNull()
  })
})
