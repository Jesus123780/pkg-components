import React from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

import { Orders } from './index'
import { useDateFormatter, type DateFormatter } from '../../../hooks/useDateFormatter'

// El barrel de moléculas arrastra imágenes que Jest no transforma.
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: jest.fn() })
})

afterAll(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
})

/**
 * AwesomeModal calls onHide after DEFAULT_MODAL_EXIT_DURATION (360 ms) plus TRANSITION_FALLBACK_GRACE (80 ms),
 * both private to AwesomeModal/index.tsx. Wait twice that span so a slow run cannot hide a close.
 */
const MODAL_EXIT_WITH_GRACE_MS = 360 + 80
async function waitPastModalExit (): Promise<void> {
  await act(async () => { await new Promise(resolve => setTimeout(resolve, MODAL_EXIT_WITH_GRACE_MS * 2)) })
}

it('usa el panel lateral compartido y conserva las acciones de pedidos', async () => {
  const close = jest.fn()
  const refresh = jest.fn()
  const view = jest.fn()

  render(
    <Orders
      isOpen
      orders={[
        { pCodeRef: 'T-1', status: 'Concluida' },
        { pCodeRef: 'T-2', status: 'Pendiente' }
      ]}
      handleSetIsOpenOrder={close}
      handleViewOrder={view}
      onRefresh={refresh}
    />
  )

  const dialog = await screen.findByRole('dialog', { name: 'Pedidos y ventas' })
  const panel = within(dialog)
  const filter = panel.getByRole('combobox', { name: 'Estado de la orden' })
  fireEvent.keyDown(filter, { key: 'ArrowDown' })
  expect(filter).toHaveAttribute('aria-expanded', 'true')
  fireEvent.keyDown(filter, { key: 'Escape' })
  fireEvent.keyUp(filter, { key: 'Escape' })
  expect(filter).toHaveAttribute('aria-expanded', 'false')
  await waitPastModalExit()
  expect(close).not.toHaveBeenCalled()

  fireEvent.keyDown(filter, { key: 'ArrowDown' })
  fireEvent.click(await panel.findByRole('option', { name: 'Concluida' }))
  expect(panel.getAllByRole('article')).toHaveLength(1)

  fireEvent.click(panel.getByRole('button', { name: 'Ver orden' }))
  expect(view).toHaveBeenCalledWith('T-1')

  fireEvent.click(panel.getByRole('button', { name: 'Actualizar órdenes' }))
  await waitFor(() => expect(panel.getByRole('button', { name: 'Actualizar órdenes' })).not.toBeDisabled())
  expect(refresh).toHaveBeenCalledTimes(1)

  fireEvent.keyDown(dialog, { key: 'Escape' })
  fireEvent.keyUp(dialog, { key: 'Escape' })
  await waitFor(() => expect(close).toHaveBeenCalledWith(false))
})

it('conserva el estado confirmado durante una actualización y permite reintentar un fallo', async () => {
  const retry = jest.fn()
  const order = { pCodeRef: 'T-1', statusOrder: { name: 'CONCLUIDA', state: 4 } }
  const { rerender } = render(
    <Orders isOpen orders={[{ ...order, syncState: 'synced' }]} onRetryOrder={retry} />
  )

  const card = await screen.findByRole('article')
  expect(within(card).getByText('CONCLUIDA').closest('[data-tone]')).toHaveAttribute('data-tone', 'success')

  rerender(<Orders isOpen orders={[{ ...order, syncState: 'loading' }]} onRetryOrder={retry} />)
  expect(screen.getByRole('article')).toBe(card)
  expect(card).toHaveAttribute('aria-busy', 'true')
  expect(within(card).getByText('CONCLUIDA')).toBeVisible()

  rerender(<Orders isOpen orders={[{ ...order, syncState: 'error' }]} onRetryOrder={retry} />)
  expect(within(card).getByText('Sin sincronizar').closest('[data-tone]')).toHaveAttribute('data-tone', 'failed')
  fireEvent.click(within(card).getByRole('button', { name: 'Reintentar' }))
  expect(retry).toHaveBeenCalledWith('T-1')
})

it('aplica cambios del formato regional dentro del panel y copia el código sin el prefijo visual', async () => {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  const writeText = jest.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

  const contextKey = Symbol.for('app.dateFormat.context')
  const globals = globalThis as typeof globalThis & { [contextKey]: React.Context<DateFormatter> }
  const date = '2026-12-03T23:40:00Z'
  function Panel ({ dateTime }: { dateTime: string }): React.ReactElement {
    const formatter = useDateFormatter()
    const DateContext = globals[contextKey]
    return (
      <DateContext.Provider value={{ ...formatter, formatDateTime: input => input === date ? dateTime : '' }}>
        <Orders isOpen orders={[{ pCodeRef: 'T-59238945', createdAt: date }]} />
      </DateContext.Provider>
    )
  }

  try {
    const { rerender } = render(<Panel dateTime='03/12/2026 18:40' />)
    expect(await screen.findByText('03/12/2026 18:40')).toHaveAttribute('datetime', date)
    rerender(<Panel dateTime='2026-12-04 00:40' />)
    expect(screen.getByText('2026-12-04 00:40')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Copiar código de venta T-59238945' }))
    expect(await screen.findByRole('button', { name: 'Código copiado' })).toBeVisible()
    expect(writeText).toHaveBeenCalledWith('T-59238945')
  } finally {
    if (clipboard !== undefined) Object.defineProperty(navigator, 'clipboard', clipboard)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
})

it('muestra quién cobró, caja y sesión y abre sus destinos', async () => {
  const session = jest.fn()
  const history = jest.fn()
  const profile = jest.fn()
  const operators = [
    { id: 'payment-1', actorRole: 'EMPLOYEE', actorEmployeeId: 'employee-1', actorEmployeeName: 'Ana Pérez' },
    { id: 'payment-2', actorRole: 'EMPLOYEE', actorEmployeeId: 'employee-1', actorEmployeeName: 'Ana Pérez' }
  ]
  const loadAdministrative = jest.fn().mockResolvedValue({
    operators,
    attendant: { employeeId: 'staff-2', name: 'María Díaz' }
  })
  const payment = {
    id: 'payment-1',
    sessionId: 'session-1',
    registerId: 'register-1',
    registerName: 'Caja principal',
    actorId: 'operator-1',
    actorName: 'ana@example.com',
    sessionOpenedAt: '2026-12-03T14:00:00Z',
    direction: 'COLLECTION',
    status: 'CONFIRMED',
    methodNameSnapshot: 'Efectivo',
    amountAppliedMinor: '250000'
  }
  render(<Orders isOpen orders={[{ pCodeRef: 'T-9', cashPaymentEvidence: [payment, { ...payment, id: 'payment-2', methodNameSnapshot: 'Tarjeta' }] }]}
    onViewSession={session} onViewFinancialHistory={history} loadOrderAdministrative={loadAdministrative} onViewEmployee={profile} />)
  const card = within(await screen.findByRole('article'))
  fireEvent.click(card.getByRole('button', { name: 'Atención, cobro y caja' }))
  const profileButton = await card.findByRole('button', { name: 'Ver perfil de Ana Pérez' })
  expect(profileButton).toBeVisible()
  expect(card.queryByText('ana@example.com')).not.toBeInTheDocument()
  fireEvent.click(profileButton)
  expect(profile).toHaveBeenCalledWith('employee-1')
  const attendant = card.getByRole('button', { name: 'Ver perfil de María Díaz' })
  expect(attendant.closest('dd')?.previousElementSibling).toHaveTextContent('Atendió')
  expect(profileButton.closest('dd')?.previousElementSibling).toHaveTextContent('Cobró')
  fireEvent.click(attendant)
  expect(profile).toHaveBeenLastCalledWith('staff-2')
  expect(card.getAllByText('Caja principal')[0]).toBeVisible()
  expect(card.getAllByText('Efectivo, Tarjeta')[0]).toBeVisible()
  const sessionLinks = card.getAllByRole('button', { name: /Sesión del/ })
  expect(sessionLinks).toHaveLength(1)
  fireEvent.click(sessionLinks[0])
  expect(session).toHaveBeenCalledWith('session-1', 'register-1')
  fireEvent.click(card.getByRole('button', { name: 'Historial financiero' }))
  expect(history).toHaveBeenCalledWith('T-9')
})

it('no atribuye devoluciones como atención ni inventa datos cuando no hay permisos', async () => {
  const { rerender } = render(<Orders isOpen orders={[{ pCodeRef: 'OLD', cashPaymentEvidence: null }]} />)
  const card = within(await screen.findByRole('article'))
  fireEvent.click(card.getByRole('button', { name: 'Atención, cobro y caja' }))
  expect(card.getByText('Información no disponible')).toBeVisible()
  expect(card.queryByRole('button', { name: /Sesión/ })).toBeNull()
  rerender(<Orders isOpen orders={[{ pCodeRef: 'OLD', cashPaymentEvidence: [] }]} />)
  expect(card.getByText('Sin cobro registrado en caja')).toBeVisible()
})

it('muestra la atención de mesa aunque no haya evidencia de cobro disponible', async () => {
  const loadAdministrative = jest.fn().mockResolvedValue({
    operators: [],
    attendant: { employeeId: 'staff-2', name: 'María Díaz' }
  })
  render(<Orders isOpen orders={[{ pCodeRef: 'T-MESA', cashPaymentEvidence: null }]}
    loadOrderAdministrative={loadAdministrative} onViewEmployee={jest.fn()} />)
  const card = within(await screen.findByRole('article'))
  fireEvent.click(card.getByRole('button', { name: 'Atención, cobro y caja' }))
  expect(await card.findByRole('button', { name: 'Ver perfil de María Díaz' })).toBeVisible()
  expect(card.getByText('Sin información de cobro')).toBeVisible()
  expect(loadAdministrative).toHaveBeenCalledWith('T-MESA')
})

const line = (overrides: Record<string, unknown> = {}) => ({
  id: 'line',
  name: 'Hamburguesa',
  quantity: 1,
  unitPrice: '26000.00',
  productTotal: '26000.00',
  lineTotal: '29000.00',
  verified: true,
  choiceGroups: [],
  extras: [],
  adjustments: [],
  ...overrides
})

it('presenta el resumen y carga productos solo al expandir, con todo legible sin acordeones anidados', async () => {
  const load = jest.fn().mockResolvedValue({
    summary: { total: '100000', currency: 'COP', productCount: 2, units: 3, paymentState: 'PAID' },
    products: [
      line({
        id: 'burger',
        name: 'Hamburguesa artesanal',
        quantity: 2,
        unitPrice: '35000.00',
        productTotal: '70000.00',
        lineTotal: '84000.00',
        note: 'Sin tomate',
        choiceGroups: [{ id: 'g', label: 'Acompañamientos', choices: [{ id: 'fries', label: 'Papas' }, { id: 'sauce', label: 'Salsa de ajo' }] }]
      }),
      line({ id: 'drink', name: 'Limonada', unitPrice: '16000.00', productTotal: '16000.00', lineTotal: '16000.00', note: 'Sin hielo' })
    ]
  })
  render(<Orders isOpen loadOrderDetails={load} orders={[{ pCodeRef: 'T-1', commercial: { total: '100000', currency: 'COP', productCount: 2, units: 3 } }]} />)
  const card = within(await screen.findByRole('article'))
  expect(card.getByText('2 productos · 3 unidades')).toBeVisible()
  expect(load).not.toHaveBeenCalled()
  fireEvent.click(card.getByRole('button', { name: 'Productos del pedido' }))
  expect(await card.findByText('Hamburguesa artesanal')).toBeVisible()
  expect(load).toHaveBeenCalledWith('T-1', ':0')
  // Sin segunda interacción: opciones y notas ya están a la vista.
  expect(card.getByText('Salsa de ajo')).toBeVisible()
  expect(card.getByText('Sin tomate')).toBeVisible()
  expect(card.queryByRole('button', { name: /personalización/i })).not.toBeInTheDocument()
  fireEvent.click(card.getByRole('button', { name: 'Atención, cobro y caja' }))
  expect(card.getByRole('button', { name: 'Productos del pedido' })).toHaveAttribute('aria-expanded', 'true')
})

it('revela el desglose agrupado por concepto dentro de la única divulgación de la línea', async () => {
  const load = jest.fn().mockResolvedValue({
    products: [line({
      extras: [{ id: 'bread', label: 'Pan brioche', quantity: 1, unitPrice: '4000.00', gross: '4000.00', net: '3000.00', recorded: false }],
      financials: {
        calculation: { steps: [{ key: 's', label: 'Subtotal de la línea (producto y complementos)', value: '30000.00', operator: '' }, { key: 'd', label: 'Descuentos aplicados', value: '1000.00', operator: '−' }, { key: 't', label: 'Total de la línea', value: '29000.00', operator: '=' }] },
        groups: [
          {
            id: 'discounts',
            title: 'Descuentos y beneficios',
            icon: 'IconTag',
            tags: [{ label: 'Descuento global', tone: 'success' }],
            rows: [
              { key: 'commercialDiscountAmount', label: 'Descuento comercial de la línea', value: '1000.00', unit: 'MONEY', effect: 'SUBTRACT', emphasis: 'strong' },
              { key: 'courtesyAmount', label: 'Cortesía del producto', value: '0.00', unit: 'MONEY', effect: 'INFO' }
            ]
          },
          { id: 'consolidation', title: 'Consolidación de la línea', icon: 'IconDollar', rows: [{ key: 'netTotal', label: 'Total de la línea', value: '29000.00', unit: 'MONEY', effect: 'TOTAL', emphasis: 'total' }] }
        ]
      }
    })]
  })
  render(<Orders isOpen loadOrderDetails={load} orders={[{ pCodeRef: 'T-1' }]} />)
  const card = within(await screen.findByRole('article'))
  fireEvent.click(card.getByRole('button', { name: 'Productos del pedido' }))
  expect(await card.findByText('Pan brioche')).toBeVisible()
  const toggle = card.getByRole('button', { name: 'Ver desglose financiero' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(toggle)
  expect(card.getByRole('region', { name: 'Descuentos y beneficios' })).toBeVisible()
  expect(card.getByText('Descuento global')).toBeVisible()
  expect(card.getByRole('region', { name: 'Cómo se obtuvo el total de la línea' })).toBeVisible()
  // Los conceptos en cero quedan detrás de un control, no en la vista principal.
  expect(card.queryByText('Cortesía del producto')).not.toBeInTheDocument()
  fireEvent.click(card.getByRole('button', { name: 'Mostrar conceptos sin importe (1)' }))
  expect(card.getByText('Cortesía del producto')).toBeVisible()
})

it('permite reintentar los productos y mantiene visible el resumen tras un error de conexión', async () => {
  const load = jest.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ summary: { total: '10000' }, products: [] })
  render(<Orders isOpen orders={[{ pCodeRef: 'T-2', commercial: { total: '10000' } }]} loadOrderDetails={load} />)
  const card = within(await screen.findByRole('article'))
  fireEvent.click(card.getByRole('button', { name: 'Productos del pedido' }))
  expect(await card.findByRole('alert')).toHaveTextContent('No pudimos cargar los productos.')
  fireEvent.click(card.getByRole('button', { name: 'Reintentar productos' }))
  expect(await card.findByText('Esta venta no tiene productos registrados.')).toBeVisible()
  expect(load).toHaveBeenCalledTimes(2)
})

it('conserva el importe original y diferencia devoluciones y estado de pago', async () => {
  render(<Orders isOpen orders={[{ pCodeRef: 'T-3', status: 'CONCLUIDA', commercial: { total: '100000', paymentState: 'PARTIALLY_REFUNDED', refundPending: true } }]} />)
  const card = within(await screen.findByRole('article'))
  expect(card.getByText('CONCLUIDA')).toBeVisible()
  expect(card.getByText('Devolución parcial')).toBeVisible()
  expect(card.getByText('Devolución pendiente')).toBeVisible()
})

it('muestra el importe devuelto confirmado sin calcular un neto en el frontend', async () => {
  render(<Orders isOpen orders={[{ pCodeRef: 'T-4', status: 'CONCLUIDA', commercial: { total: '10000', currency: 'COP', confirmedRefund: '3000' } }]} />)
  const card = within(await screen.findByRole('article'))
  const refunded = card.getByText(/Devuelto/)
  expect(refunded).toBeVisible()
  expect(refunded.textContent).toMatch(/^Devuelto \$\s3\.000,00$/)
  // Ni neto (10.000 − 3.000) ni línea de neto.
  expect(card.queryByText(/7\.000/)).toBeNull()
  expect(card.queryByText(/Neto/)).toBeNull()
})

it('no muestra la línea de devolución cuando no hay importe confirmado', async () => {
  render(<Orders isOpen orders={[{ pCodeRef: 'T-5', status: 'CONCLUIDA', commercial: { total: '10000', currency: 'COP', confirmedRefund: '0' } }]} />)
  const card = within(await screen.findByRole('article'))
  expect(card.queryByText(/Devuelto/)).toBeNull()
})

it('muestra el descuento por línea y el resumen de pago con propina como en el detalle de la venta', async () => {
  const load = jest.fn().mockResolvedValue({
    summary: { total: '74400.00', currency: 'COP', discount: '3600.00' },
    products: [line({
      id: 'line',
      name: 'Bandeja 3 carnes',
      quantity: 2,
      unitPrice: '36000.00',
      productTotal: '72000.00',
      lineTotal: '68400.00',
      adjustments: [{ key: 'commercialDiscountAmount', label: 'Descuento comercial de la línea', value: '3600.00', effect: 'SUBTRACT', percent: 5 }],
      financials: {
        groups: [{
          id: 'discounts',
          title: 'Descuentos y beneficios',
          icon: 'IconTag',
          rows: [
            { key: 'globalDiscountAmount', label: 'Descuento global asignado', value: '3600.00', unit: 'MONEY', effect: 'SUBTRACT' },
            { key: 'lineSubtotal', label: 'Subtotal de la línea', value: '72000.00', unit: 'MONEY', effect: 'INFO', emphasis: 'strong' }
          ]
        }]
      }
    })],
    financial: {
      verified: true,
      warnings: [],
      rows: [
        { key: 'gross', label: 'Subtotal cobrable', value: '72000.00', unit: 'MONEY', effect: 'TOTAL' },
        { key: 'discount', label: 'Descuento comercial', value: '3600.00', unit: 'MONEY', effect: 'SUBTRACT' },
        { key: 'tip', label: 'Propina', value: '6000.00', unit: 'MONEY', effect: 'ADD' },
        { key: 'payableTotal', label: 'Total a pagar', value: '74400.00', unit: 'MONEY', effect: 'TOTAL' }
      ],
      calculationRows: [{ key: 'productNet', label: 'Neto de productos', value: '68400.00', unit: 'MONEY', effect: 'INFO' }]
    }
  })
  render(<Orders isOpen loadOrderDetails={load} orders={[{ pCodeRef: 'T-99790000' }]} />)
  const card = within(await screen.findByRole('article'))
  fireEvent.click(card.getByRole('button', { name: 'Productos del pedido' }))
  expect(await card.findByText('Descuento comercial de la línea')).toBeVisible()
  expect(card.getByText('Neto de la línea').closest('div')).toHaveTextContent('68.400')
  const payment = within(card.getByRole('region', { name: 'Resumen de pago' }))
  expect(payment.getByText('Propina')).toBeVisible()
  const headerTotal = screen.getByRole('article', { name: 'Venta T-99790000' }).querySelector('p.total')?.textContent
  expect(headerTotal).toMatch(/74\.400,00$/)
  expect(headerTotal).toBe(payment.getByText('Total a pagar').closest('div')?.querySelector('dd')?.textContent)
  expect(payment.getByText('Descuento comercial').closest('div')?.querySelector('dd')?.textContent).toMatch(/^− /)
  fireEvent.click(card.getByRole('button', { name: 'Ver desglose financiero' }))
  expect(card.getByText('Descuento global asignado')).toBeVisible()
  expect(payment.getByText('Total a pagar').closest('div')).toHaveAttribute('data-total', 'true')
  fireEvent.click(card.getByRole('button', { name: 'Cálculo detallado' }))
  expect(payment.getByText('Neto de productos')).toBeVisible()
})

it('formatea cantidades del resumen con el formato numérico de la tienda, sin imprimir números crudos', async () => {
  render(<Orders isOpen orders={[{ pCodeRef: 'T-12', commercial: { total: '1500', currency: 'COP', productCount: 1200, units: 2.5, returnedUnits: 1500, cancelledRefundCount: 1200, cancelledRefund: '3000' } }]} />)
  const card = within(await screen.findByRole('article'))
  expect(card.getByText('1.200 productos · 2,5 unidades')).toBeVisible()
  expect(card.getByText('1.500 devueltas')).toBeVisible()
  expect(card.getByText('Solicitudes de devolución canceladas').nextElementSibling?.textContent).toMatch(/^1\.200 · \$\s3\.000,00$/)
})

it('muestra Atendió sin enlace cuando no hay perfil abrible y distingue al dueño', async () => {
  const loadAdministrative = jest.fn().mockResolvedValue({
    operators: [],
    attendant: { employeeId: null, name: 'Laura Gómez', role: 'SUPERADMIN' }
  })
  render(<Orders isOpen orders={[{ pCodeRef: 'T-10' }]} loadOrderAdministrative={loadAdministrative} />)
  const card = within(await screen.findByRole('article'))
  fireEvent.click(card.getByRole('button', { name: 'Atención, cobro y caja' }))
  const name = await card.findByText('Laura Gómez')
  expect(name.closest('dd')?.previousElementSibling).toHaveTextContent('Atendió')
  expect(card.queryByRole('button', { name: 'Ver perfil de Laura Gómez' })).not.toBeInTheDocument()
  expect(name.closest('dd')).toHaveTextContent('SUPERADMIN')
})

describe('presentation helpers', () => {
  it('maps payment methods and channels to semantic icons', () => {
    const { paymentMethodIcon, channelIcon } = require('./presentation')
    expect(paymentMethodIcon('Efectivo')).toBe('IconBanknote')
    expect(paymentMethodIcon('Tarjeta débito')).toBe('IconCreditCard')
    expect(paymentMethodIcon('Transferencia')).toBe('IconTransfer')
    expect(paymentMethodIcon('Otro')).toBe('IconWallet')
    expect(channelIcon('Pedido online')).toBe('IconGlobe')
    expect(channelIcon('Venta en local')).toBe('IconStore')
  })
})

it('los contadores respetan el formato numérico de la tienda (miles)', async () => {
  const { setNumberLocale } = jest.requireActual('../../../utils/numberLocale')
  const many = Array.from({ length: 1200 }, (_, index) => ({ pCodeRef: `T-${index}` }))
  try {
    setNumberLocale('es-CO')
    const { unmount } = render(<Orders isOpen orders={many} />)
    expect(await screen.findByText('1.200 recibidas')).toBeVisible()
    expect(screen.getByText(/1\.200 registros/)).toBeVisible()
    unmount()
    setNumberLocale('en-US')
    render(<Orders isOpen orders={many} />)
    expect(await screen.findByText('1,200 recibidas')).toBeVisible()
  } finally {
    setNumberLocale('es-CO')
  }
}, 30000)

describe('búsqueda y filtros del listado', () => {
  const sample = [
    { pCodeRef: 'T-100', status: 'Concluida', commercial: { client: 'María Gómez', table: 'Mesa 4' } },
    { pCodeRef: 'T-200', status: 'Pendiente', commercial: { client: 'José Pérez' } },
    { pCodeRef: 'T-300', status: 'Concluida', commercial: { client: 'Ángela Ruiz' } }
  ]

  it('busca por código, cliente o mesa sin distinguir mayúsculas ni acentos', async () => {
    render(<Orders isOpen orders={sample} />)
    const dialog = within(await screen.findByRole('dialog', { name: 'Pedidos y ventas' }))
    const search = dialog.getByRole('textbox', { name: 'Buscar pedidos y ventas' })

    fireEvent.change(search, { target: { value: 'angela' } })
    expect(dialog.getAllByRole('article')).toHaveLength(1)
    expect(dialog.getByText('1 de 3 cargadas')).toBeVisible()

    fireEvent.change(search, { target: { value: 'mesa 4' } })
    expect(dialog.getAllByRole('article')).toHaveLength(1)
    expect(dialog.getByRole('article', { name: 'Venta T-100' })).toBeVisible()

    fireEvent.change(search, { target: { value: 'nada' } })
    expect(dialog.queryAllByRole('article')).toHaveLength(0)
    expect(dialog.getByText('Ninguna orden cargada coincide con la búsqueda')).toBeVisible()
    expect(dialog.getByText('0 de 3 cargadas')).toHaveAttribute('role', 'status')
  })

  it('busca el código con el prefijo # que muestra la tarjeta', async () => {
    const { normalizeOrderQuery } = jest.requireActual('./presentation')
    expect(normalizeOrderQuery('  #T-8 ')).toBe('t-8')
    expect(normalizeOrderQuery('##t-8')).toBe('t-8')
    render(<Orders isOpen orders={sample} />)
    const dialog = within(await screen.findByRole('dialog', { name: 'Pedidos y ventas' }))
    fireEvent.change(dialog.getByRole('textbox', { name: 'Buscar pedidos y ventas' }), { target: { value: '#T-200' } })
    expect(dialog.getAllByRole('article')).toHaveLength(1)
    expect(dialog.getByRole('article', { name: 'Venta T-200' })).toBeVisible()
  })

  it('Escape vacía la búsqueda sin cerrar el panel y, con el campo vacío, lo cierra', async () => {
    const close = jest.fn()
    render(<Orders isOpen orders={sample} handleSetIsOpenOrder={close} />)
    const dialog = within(await screen.findByRole('dialog', { name: 'Pedidos y ventas' }))
    const search = dialog.getByRole('textbox', { name: 'Buscar pedidos y ventas' })
    fireEvent.change(search, { target: { value: 'T-2' } })
    expect(dialog.getAllByRole('article')).toHaveLength(1)

    fireEvent.keyDown(search, { key: 'Escape' })
    // Chromium vacía type=search en keydown, antes del keyup que escucha el modal.
    fireEvent.change(search, { target: { value: '' } })
    // Tecla mantenida: las repeticiones ven el campo ya vacío y no deben cambiar la decisión.
    fireEvent.keyDown(search, { key: 'Escape', repeat: true })
    fireEvent.keyUp(search, { key: 'Escape' })
    expect(search).toHaveValue('')
    expect(dialog.getAllByRole('article')).toHaveLength(3)
    await waitPastModalExit()
    expect(close).not.toHaveBeenCalled()

    fireEvent.keyDown(search, { key: 'Escape' })
    fireEvent.keyUp(search, { key: 'Escape' })
    await waitFor(() => expect(close).toHaveBeenCalledWith(false))
  })

  it('limpia la búsqueda al reabrir el panel para no ocultar el pedido que lo abrió', async () => {
    const { rerender } = render(<Orders isOpen orders={sample} />)
    const dialog = within(await screen.findByRole('dialog', { name: 'Pedidos y ventas' }))
    fireEvent.change(dialog.getByRole('textbox', { name: 'Buscar pedidos y ventas' }), { target: { value: 'ángela' } })
    expect(dialog.getAllByRole('article')).toHaveLength(1)

    rerender(<Orders isOpen={false} orders={sample} />)
    const incoming = [{ pCodeRef: 'T-400', status: 'Pendiente' }, ...sample]
    rerender(<Orders isOpen orders={incoming} />)
    const reopened = within(await screen.findByRole('dialog', { name: 'Pedidos y ventas' }))
    expect(reopened.getByRole('textbox', { name: 'Buscar pedidos y ventas' })).toHaveValue('')
    expect(reopened.getByRole('article', { name: 'Venta T-400' })).toBeVisible()
    expect(reopened.getAllByRole('article')).toHaveLength(4)
  })

  it('muestra filtros activos y los limpia con un solo control', async () => {
    render(<Orders isOpen orders={sample} />)
    const dialog = within(await screen.findByRole('dialog', { name: 'Pedidos y ventas' }))
    fireEvent.change(dialog.getByRole('textbox', { name: 'Buscar pedidos y ventas' }), { target: { value: 'T-' } })
    fireEvent.keyDown(dialog.getByRole('combobox', { name: 'Estado de la orden' }), { key: 'ArrowDown' })
    fireEvent.click(await dialog.findByRole('option', { name: 'Pendiente' }))
    expect(dialog.getByRole('button', { name: 'Limpiar filtros (2 activos)' })).toBeVisible()
    expect(dialog.getAllByRole('article')).toHaveLength(1)
    expect(dialog.getByText('1 de 3 cargadas')).toHaveAttribute('role', 'status')

    fireEvent.click(dialog.getByRole('button', { name: /Limpiar filtros/ }))
    expect(dialog.getAllByRole('article')).toHaveLength(3)
    // Sin filtros, el total visible no es región viva: las llegadas ya las anuncian las métricas.
    expect(dialog.getByText('3 registros')).not.toHaveAttribute('role', 'status')
    expect(dialog.getByText('3 registros').querySelector('[role="status"]')).toBeEmptyDOMElement()
    expect(dialog.queryByRole('button', { name: /Limpiar filtros/ })).toBeNull()
    expect(dialog.getByRole('textbox', { name: 'Buscar pedidos y ventas' })).toHaveValue('')
  })

  it('conserva búsqueda y estado al actualizar los datos', async () => {
    const refresh = jest.fn()
    const { rerender } = render(<Orders isOpen orders={sample} onRefresh={refresh} />)
    const dialog = within(await screen.findByRole('dialog', { name: 'Pedidos y ventas' }))
    const search = dialog.getByRole('textbox', { name: 'Buscar pedidos y ventas' })
    // 'ez' coincide con Gómez (Concluida) y Pérez (Pendiente): solo el estado deja una.
    fireEvent.change(search, { target: { value: 'ez' } })
    expect(dialog.getAllByRole('article')).toHaveLength(2)
    fireEvent.keyDown(dialog.getByRole('combobox', { name: 'Estado de la orden' }), { key: 'ArrowDown' })
    fireEvent.click(await dialog.findByRole('option', { name: 'Concluida' }))
    expect(dialog.getAllByRole('article')).toHaveLength(1)
    fireEvent.click(dialog.getByRole('button', { name: 'Actualizar órdenes' }))
    await waitFor(() => expect(dialog.getByRole('button', { name: 'Actualizar órdenes' })).not.toBeDisabled())
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(search).toHaveValue('ez')
    expect(dialog.getAllByRole('article')).toHaveLength(1)
    expect(dialog.getByRole('article', { name: 'Venta T-100' })).toBeVisible()
    expect(dialog.getByRole('button', { name: 'Limpiar filtros (2 activos)' })).toBeVisible()

    // Nueva lista (otra identidad): un pedido que coincide con búsqueda y estado, y otro que no.
    rerender(<Orders isOpen onRefresh={refresh} orders={[
      ...sample.map(order => ({ ...order })),
      { pCodeRef: 'T-500', status: 'Concluida', commercial: { client: 'Luis Báez' } },
      { pCodeRef: 'T-600', status: 'Concluida', commercial: { client: 'Ana Ruiz' } }
    ]} />)
    expect(search).toHaveValue('ez')
    expect(dialog.getAllByRole('article').map(article => article.getAttribute('aria-label'))).toEqual(['Venta T-100', 'Venta T-500'])
    expect(dialog.getByText('2 de 5 cargadas')).toHaveAttribute('role', 'status')
    expect(dialog.getByRole('button', { name: 'Limpiar filtros (2 activos)' })).toBeVisible()
  })
})

describe('devoluciones en la tarjeta', () => {
  it('una devolución total encabeza la tarjeta como "Devuelta" y conserva el estado del pedido como secundario', async () => {
    render(<Orders isOpen orders={[{ pCodeRef: 'T-53894544', status: 'CONCLUIDA', commercial: { total: '10000.00', currency: 'COP', paymentState: 'FULLY_REFUNDED', refundStatus: 'FULLY_REFUNDED' } }]} />)
    const card = within(await screen.findByRole('article'))
    expect(card.getByText('Devuelta').closest('[data-tone]')).toHaveAttribute('data-tone', 'refunded')
    expect(card.queryByText('CONCLUIDA')).toBeNull()
    const operational = card.getByText('Pedido: Concluida').closest('[data-tone]')
    expect(operational).toHaveAttribute('data-tone', 'expired')
    expect(operational?.querySelector('svg')).toBeNull()
    expect(card.queryByText('Devolución total')).toBeNull()
    expect(card.getByText('Venta original')).toBeVisible()
  })

  it('una devolución total sin monto en el resumen remite al historial financiero sin calcularlo', async () => {
    const onViewFinancialHistory = jest.fn()
    render(<Orders isOpen onViewFinancialHistory={onViewFinancialHistory} orders={[{ pCodeRef: 'T-D1', status: 'CONCLUIDA', commercial: { total: '10000.00', currency: 'COP', paymentState: 'FULLY_REFUNDED' } }]} />)
    const card = within(await screen.findByRole('article'))
    expect(card.queryByText(/^Devuelto/)).toBeNull()
    fireEvent.click(card.getByRole('button', { name: 'historial financiero' }))
    expect(onViewFinancialHistory).toHaveBeenCalledWith('T-D1')
  })

  it('una devolución total con monto confirmado lo muestra como cifra principal', async () => {
    render(<Orders isOpen orders={[{ pCodeRef: 'T-D2', status: 'CONCLUIDA', commercial: { total: '10000.00', currency: 'COP', paymentState: 'FULLY_REFUNDED', confirmedRefund: '9000.00' } }]} />)
    const card = within(await screen.findByRole('article'))
    expect(card.getByText('Venta original')).toBeVisible()
    expect(card.getByText('Devuelto')).toBeVisible()
    expect(card.getByText('Devuelto').nextElementSibling?.textContent).toMatch(/9\.000,00/)
  })

  it('una venta corregida encabeza como "Corregida" y no afirma que se devolvió dinero ni unidades al cliente', async () => {
    const onViewFinancialHistory = jest.fn()
    const commercial = { total: '15000.00', currency: 'COP', paymentState: 'FULLY_REFUNDED', refundStatus: 'FULLY_REFUNDED', corrected: true, confirmedRefund: '15000.00', returnedUnits: 1 }
    render(<Orders isOpen onViewFinancialHistory={onViewFinancialHistory} orders={[{ pCodeRef: 'T-1-V2', status: 'CONCLUIDA', commercial }, { pCodeRef: 'T-2-V2', status: 'CONCLUIDA', commercial: { ...commercial, confirmedRefund: null, returnedUnits: null } }]} />)
    for (const name of ['Venta T-1-V2', 'Venta T-2-V2']) {
      const element = await screen.findByRole('article', { name })
      const card = within(element)
      expect(card.getByText('Corregida').closest('[data-tone]')).toHaveAttribute('data-tone', 'expired')
      expect(card.getByText('Venta original')).toBeVisible()
      expect(card.getByText('Se registró de nuevo con lo correcto')).toBeVisible()
      expect(element.textContent).not.toMatch(/Devuel|devuel|Devolución/)
    }
  })

  it('una venta cancelada sin cobro encabeza la tarjeta como "Cancelada" sin repetir el estado', async () => {
    render(<Orders isOpen orders={[
      { pCodeRef: 'T-C1', status: 'CONCLUIDA', commercial: { total: '10000.00', currency: 'COP', paymentState: 'CANCELLED' } },
      { pCodeRef: 'T-C2', status: 'CANCELADA', commercial: { total: '10000.00', currency: 'COP', paymentState: 'CANCELLED' } }
    ]} />)
    const concluded = within(await screen.findByRole('article', { name: 'Venta T-C1' }))
    expect(concluded.getByText('Cancelada').closest('[data-tone]')).toHaveAttribute('data-tone', 'failed')
    expect(concluded.getByText('Pedido: Concluida')).toBeVisible()
    expect(concluded.queryByText('Cancelada sin cobro')).toBeNull()
    const cancelled = within(screen.getByRole('article', { name: 'Venta T-C2' }))
    expect(cancelled.getByText('Cancelada')).toBeVisible()
    expect(cancelled.queryByText(/^Pedido /)).toBeNull()
  })

  it('una devolución parcial muestra el importe original sin tacharlo', async () => {
    render(<Orders isOpen orders={[{ pCodeRef: 'T-7', status: 'CONCLUIDA', commercial: { total: '10000.00', currency: 'COP', paymentState: 'PARTIALLY_REFUNDED' } }]} />)
    const card = within(await screen.findByRole('article'))
    expect(card.getByText('Venta original')).toBeVisible()
    expect(card.getByText('Devolución parcial').closest('[data-tone]')).toHaveAttribute('data-tone', 'refunded')
    expect(card.getByText('CONCLUIDA').closest('[data-tone]')).toHaveAttribute('data-tone', 'success')
  })

  it('una venta pagada no muestra el contexto de devolución', async () => {
    render(<Orders isOpen orders={[{ pCodeRef: 'T-8', status: 'CONCLUIDA', commercial: { total: '10000.00', currency: 'COP', paymentState: 'PAID' } }]} />)
    const card = within(await screen.findByRole('article'))
    expect(card.queryByText('Venta original')).toBeNull()
    expect(card.getByText('Pagada').closest('[data-tone]')).toHaveAttribute('data-tone', 'success')
  })
})
