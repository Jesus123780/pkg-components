import { elapsedLabel, floorSummary, groupFloor, type FloorTableView } from './helpers'

const table = (tableId: string, section: string | null, status: FloorTableView['status'], guests?: number): FloorTableView => ({
  tableId, tableName: `Mesa ${tableId}`, seats: 4, section, tableState: status === 'INACTIVE' ? 0 : 1, status,
  session: guests != null ? { sessionId: `s${tableId}`, status: 'OPEN', guests, openedAt: '2026-11-30T10:00:00Z', version: 1, orderCount: 1, itemCount: 1, consumedTotal: '0.00', paidTotal: '0.00', pendingTotal: '0.00' } : null
})

describe('TableFloor helpers', () => {
  it('formatea el tiempo transcurrido', () => {
    const start = '2026-11-30T10:00:00Z'
    expect(elapsedLabel(start, Date.parse('2026-11-30T10:00:30Z'))).toBe('Ahora')
    expect(elapsedLabel(start, Date.parse('2026-11-30T10:24:00Z'))).toBe('Hace 24 min')
    expect(elapsedLabel(start, Date.parse('2026-11-30T11:00:00Z'))).toBe('Hace 1 h')
    expect(elapsedLabel(start, Date.parse('2026-11-30T11:20:00Z'))).toBe('Hace 1 h 20 min')
  })

  it('agrupa por sección, ordena con números naturales y filtra sin tildes', () => {
    const tables = [table('10', 'Terraza', 'AVAILABLE'), table('2', 'Salón', 'OCCUPIED', 3), table('1', 'Salón', 'AVAILABLE'), table('3', null, 'INACTIVE')]
    expect(groupFloor(tables, { search: '', status: 'ALL' }).map(g => [g.section, g.tables.map(t => t.tableId)]))
      .toEqual([['Salón', ['1', '2']], ['Sin sección', ['3']], ['Terraza', ['10']]])
    expect(groupFloor(tables, { search: 'salon', status: 'OCCUPIED' })).toEqual([{ section: 'Salón', tables: [tables[1]] }])
  })

  it('resume ocupación sin contar mesas inactivas', () => {
    const summary = floorSummary([table('1', 'A', 'OCCUPIED', 2), table('2', 'A', 'PAYMENT_PENDING', 4), table('3', 'A', 'AVAILABLE'), table('4', 'A', 'INACTIVE')])
    expect(summary).toMatchObject({ total: 4, occupied: 1, paymentPending: 1, available: 1, inactive: 1, occupancy: 67, guests: 6 })
  })
})
