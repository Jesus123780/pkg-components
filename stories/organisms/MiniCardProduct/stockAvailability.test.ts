import { stockAvailability } from './stockAvailability'

describe('stockAvailability', () => {
  it.each([
    ['disponible', { manageStock: true, stock: 9, availableStock: 9 }, '9 disponibles', 'success', false],
    ['una unidad', { manageStock: true, stock: 1 }, '1 disponible', 'success', false],
    ['descuenta lo apartado', { manageStock: true, stock: 9, reservedStock: 4, availableStock: 5 }, '5 disponibles', 'success', false],
    ['agotado', { manageStock: true, stock: 0 }, 'Agotado', 'failed', true],
    ['todo reservado', { manageStock: true, stock: 3, reservedStock: 3, availableStock: 0 }, 'Todo reservado', 'pending', true],
    ['más apartado que existencias', { manageStock: true, stock: 1, reservedStock: 3, availableStock: -2 }, 'Inventario inconsistente', 'review', true]
  ])('%s', (_, input, label, tone, soldOut) => {
    expect(stockAvailability(input)).toMatchObject({ label, tone, soldOut })
  })

  it('sin control de inventario nunca está agotado y cuenta los pedidos abiertos', () => {
    expect(stockAvailability({ manageStock: false, stock: 0, reservedStock: 5, openOrderUnits: 2 })).toMatchObject({ managed: false, soldOut: false, inOrders: 2 })
  })
})
