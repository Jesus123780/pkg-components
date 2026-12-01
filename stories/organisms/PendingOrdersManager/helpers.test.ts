import {
  elapsedLabel,
  hasChanges,
  lineLimits,
  lineBase,
  lineExtras,
  lineTotal,
  matchesSearch,
  sortOrders,
  totalsOf,
  unitOf,
  withQuantity
} from './helpers'
import type { PendingOrderListItem, PendingOrderProduct } from './types'

const burger: PendingOrderProduct = {
  pId: 'p-1',
  pName: 'Hamburguesa',
  ProQuantity: 2,
  unitPrice: 7000,
  ProPrice: 14000,
  dataExtra: [
    { exPid: 'e-1', extraName: 'Queso', quantity: 2, extraPrice: 2000, newExtraPrice: 4000 },
    { exPid: 'e-2', extraName: 'Tocineta', quantity: 0, extraPrice: 3000 }
  ]
}

const order = (patch: Partial<PendingOrderListItem>): PendingOrderListItem => ({
  id: 'o',
  ticket: 'ESP-1',
  status: 'PENDING',
  products: [burger],
  total: 0,
  createdAt: '2026-11-30T10:00:00.000Z',
  ...patch
})

describe('PendingOrdersManager helpers', () => {
  it('separa base, complementos y total de la línea', () => {
    expect(unitOf(burger)).toBe(7000)
    expect(lineBase(burger)).toBe(14000)
    expect(lineExtras(burger)).toEqual([{ key: 'e-1', name: 'Queso', quantity: 2, total: 4000 }])
    expect(lineTotal(burger)).toBe(18000)
    expect(lineTotal({ ...burger, free: true })).toBe(4000)
  })

  it('cambiar la cantidad recalcula la base', () => {
    expect(withQuantity(burger, 3)).toMatchObject({ ProQuantity: 3, ProPrice: 21000 })
  })

  it('totales: el % se recalcula y el monto fijo no supera el subtotal', () => {
    expect(totalsOf([burger], { discountPercent: 10 })).toEqual({ subtotal: 18000, discount: 1800, total: 16200, units: 2 })
    expect(totalsOf([burger], { discountAmount: 50000 }).total).toBe(0)
  })

  it('solo hay cambios si cambia una cantidad o una línea', () => {
    expect(hasChanges([burger], [burger])).toBe(false)
    expect(hasChanges([withQuantity(burger, 2)], [burger])).toBe(false)
    expect(hasChanges([withQuantity(burger, 3)], [burger])).toBe(true)
    expect(hasChanges([], [burger])).toBe(true)
  })

  it('tiempo de espera legible', () => {
    const created = '2026-11-30T10:00:00.000Z'
    const at = (minutes: number): number => new Date(created).getTime() + minutes * 60000
    expect(elapsedLabel(created, at(0))).toBe('Ahora')
    expect(elapsedLabel(created, at(12))).toBe('12 min')
    expect(elapsedLabel(created, at(80))).toBe('1 h 20 min')
    expect(elapsedLabel(created, at(60 * 26))).toBe('1 d')
  })

  it('ordena FIFO por defecto, recientes o por total', () => {
    const a = order({ id: 'a', total: 5, createdAt: '2026-11-30T10:00:00.000Z' })
    const b = order({ id: 'b', total: 9, createdAt: '2026-11-30T11:00:00.000Z' })
    expect(sortOrders([b, a], 'oldest').map(item => item.id)).toEqual(['a', 'b'])
    expect(sortOrders([a, b], 'newest').map(item => item.id)).toEqual(['b', 'a'])
    expect(sortOrders([a, b], 'total').map(item => item.id)).toEqual(['b', 'a'])
  })

  it('busca por ticket, cliente, referencia o producto', () => {
    const item = order({ reference: 'Mesa 4', customer: { name: 'Ana', phone: '300' } })
    expect(matchesSearch(item, 'mesa')).toBe(true)
    expect(matchesSearch(item, 'hambur')).toBe(true)
    expect(matchesSearch(item, '300')).toBe(true)
    expect(matchesSearch(item, 'pizza')).toBe(false)
  })

  it('limita la cantidad al stock vendible más lo que la orden ya reserva', () => {
    const one = { ...burger, ProQuantity: 2 }
    expect(lineLimits([one], [one], { 'p-1': 3 }, true)).toEqual([5])
    expect(lineLimits([one], [one], { 'p-1': 3 }, false)).toEqual([3])
    expect(lineLimits([one, { ...one, ProQuantity: 1 }], [one], { 'p-1': 0 }, true)).toEqual([1, 0])
    expect(lineLimits([{ ...one, pId: 'x' }], [], { 'p-1': 3 }, true)).toEqual([null])
  })
})
