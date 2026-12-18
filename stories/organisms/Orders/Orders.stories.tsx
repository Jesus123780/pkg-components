import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Orders } from './index'
import { orderProductFixtures } from '../OrderProductDetail/fixtures'
import type { OrderCommercialDetail, OrderInboxItem } from './types'

const commercial = {
  currency: 'COP',
  total: '100000.00',
  productCount: 2,
  units: 3,
  discount: '0.00',
  taxIncluded: '0.00',
  taxAdded: '0.00',
  paymentState: 'PAID',
  orderType: 'Venta en local',
  client: 'John Doe Doe'
}
const payment = {
  id: 'payment-1',
  sessionId: 'session-1',
  registerId: 'register-1',
  registerName: 'Caja 1',
  actorId: 'operator-1',
  actorName: 'Ana Pérez',
  sessionOpenedAt: '2026-12-03T14:00:00Z',
  direction: 'COLLECTION',
  status: 'CONFIRMED',
  methodNameSnapshot: 'Efectivo',
  amountAppliedMinor: '10000000'
}
const sample: OrderCommercialDetail = {
  summary: commercial,
  products: [orderProductFixtures.customized, orderProductFixtures.withExtras]
}
const orders: OrderInboxItem[] = [
  { pCodeRef: 'T-59238945', createdAt: '2026-12-03T23:40:00Z', status: 'CONCLUIDA', syncState: 'synced', commercial, cashPaymentEvidence: [payment] },
  { pCodeRef: 'T-88889401', createdAt: '2026-12-03T23:38:00Z', status: 'CONCLUIDA', syncState: 'synced', commercial, cashPaymentEvidence: [payment] },
  { pCodeRef: 'T-63999524', createdAt: '2026-12-03T21:42:00Z', status: 'PENDIENTE', syncState: 'synced', commercial: { ...commercial, paymentState: 'UNPAID' }, cashPaymentEvidence: [] }
]
const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Vista de órdenes recientes. El padre proporciona `orders` y carga el detalle de la orden seleccionada con `loadOrderDetails`.\n\n' +
          'Compara la carga, los errores de conexión y las devoluciones. Distingue la actualización de la lista mediante `onRefresh` del reintento de una orden concreta mediante `onRetryOrder`.'
      }
    }
  },
  title: 'organisms/orders',
  component: Orders,
  args: {
    isOpen: true,
    orders,
    loadOrderDetails: async () => sample,
    onRefresh: async () => {},
    handleViewOrder: () => {},
    onRetryOrder: () => {},
    onViewSession: () => {},
    onViewFinancialHistory: () => {}
  },
  render: function Render (args) {
    const [open, setOpen] = React.useState(args.isOpen)
    return <><button type='button' onClick={() => setOpen(true)}>Abrir pedidos</button><Orders {...args} isOpen={open} handleSetIsOpenOrder={setOpen} /></>
  }
} satisfies Meta<typeof Orders>
export default meta
export const Default: StoryObj<typeof meta> = {}
export const AdministrativeOperators: StoryObj<typeof meta> = {
  render: function Render (args) {
    const [open, setOpen] = React.useState(true)
    const [destination, setDestination] = React.useState('')
    const operatorOrders: OrderInboxItem[] = [
      { ...orders[0], pCodeRef: 'T-EMPLEADO', cashPaymentEvidence: [{ ...payment, actorName: 'ana@example.com' }] },
      { ...orders[0], pCodeRef: 'T-PROPIETARIO', cashPaymentEvidence: [{ ...payment, actorId: 'owner', actorName: 'Propietario' }] },
      { ...orders[0], pCodeRef: 'T-VINCULADO', cashPaymentEvidence: [{ ...payment, actorId: 'linked-owner', actorName: 'Propietario vinculado' }] }
    ]
    return <>
      <output aria-label='Ruta del perfil'>{destination}</output>
      <Orders {...args} orders={operatorOrders} isOpen={open} handleSetIsOpenOrder={value => setOpen(value ?? false)}
        linkedOwnerIds={['linked-owner']}
        loadOrderOperators={async reference => [{
          id: payment.id,
          actorRole: reference === 'T-EMPLEADO' ? 'EMPLOYEE' : 'SUPERADMIN',
          actorEmployeeId: reference === 'T-EMPLEADO' ? 'employee-fixture' : null,
          actorEmployeeName: reference === 'T-EMPLEADO' ? 'Ana Pérez' : null
        }]}
        onViewEmployee={employeeId => {
          setDestination(`/management/employees/${encodeURIComponent(employeeId)}`)
          setOpen(false)
        }}
      />
    </>
  }
}
export const ManyProducts: StoryObj<typeof meta> = {
  args: {
    orders: [{ ...orders[0], commercial: { ...commercial, total: '320000', productCount: 20, units: 20 } }],
    loadOrderDetails: async () => ({ summary: { ...commercial, total: '320000', productCount: 20, units: 20 }, products: Array.from({ length: 20 }, (_, index) => ({ ...sample.products[1], id: `drink-${index}`, name: `Limonada de coco ${index + 1}` })) })
  }
}
export const LongNames: StoryObj<typeof meta> = {
  args: {
    orders: [{ ...orders[0], pCodeRef: 'VENTA-IDENTIFICADOR-EXTENSO-59238945-2026', commercial: { ...commercial, client: 'Cliente con nombre extremadamente largo para comprobar la distribución del pedido' }, cashPaymentEvidence: [{ ...payment, actorName: 'juvinaojesusd.nombre.extremadamentelargo@example.com', registerName: 'Caja principal del restaurante y punto de venta comercial' }] }],
    loadOrderDetails: async () => ({ ...sample, products: [{ ...sample.products[0], name: 'Hamburguesa artesanal de la casa con ingredientes especiales y un nombre muy largo' }] })
  }
}
export const ConnectionError: StoryObj<typeof meta> = {
  args: { orders: [{ ...orders[0], syncState: 'error' }], loadOrderDetails: async () => { throw new Error('Sin conexión') } }
}
export const Loading: StoryObj<typeof meta> = {
  args: { orders: [{ pCodeRef: 'T-59238945', syncState: 'loading' }], loadOrderDetails: async () => await new Promise<OrderCommercialDetail>(() => {}) }
}
export const Refunds: StoryObj<typeof meta> = {
  args: {
    orders: [
      { ...orders[0], commercial: { ...commercial, paymentState: 'PARTIALLY_REFUNDED', refundPending: true } },
      { ...orders[1], commercial: { ...commercial, paymentState: 'FULLY_REFUNDED' } },
      { ...orders[2], pCodeRef: 'T-71002233', status: 'CONCLUIDA', commercial: { ...commercial, paymentState: 'CANCELLED' }, cashPaymentEvidence: [] }
    ]
  }
}
export const Empty: StoryObj<typeof meta> = { args: { orders: [] } }
/** Confirmed refund is shown as its own amount; no net is computed in the frontend. */
export const RefundedAmount: StoryObj<typeof meta> = {
  args: { orders: [{ ...orders[0], commercial: { ...commercial, paymentState: 'PARTIALLY_REFUNDED', confirmedRefund: '30000.00' } }] }
}
/** Sale fully discounted: a zero amount is valid and is not flagged. */
export const ZeroTotalDiscount: StoryObj<typeof meta> = {
  args: { orders: [{ ...orders[0], commercial: { ...commercial, total: '0.00', discount: '100000.00', productCount: 1, units: 1 }, cashPaymentEvidence: [] }] }
}
/** Multiple collections in different methods and registers: 60.000 + 40.000 = total 100.000. */
export const MultipleMethods: StoryObj<typeof meta> = {
  args: {
    orders: [{
      ...orders[0],
      cashPaymentEvidence: [
        { ...payment, amountAppliedMinor: '6000000' },
        { ...payment, id: 'payment-2', amountAppliedMinor: '4000000', methodNameSnapshot: 'Tarjeta débito', registerId: 'register-2', registerName: 'Caja 2', sessionId: 'session-2' }
      ]
    }]
  }
}
/** Search and status filter over the loaded orders; open the panel and type to exercise them. */
export const SearchAndFilters: StoryObj<typeof meta> = { args: { orders } }

/**
 * The panel is position:fixed and portals to body, so a wrapper cannot narrow it. A transformed
 * body becomes the containing block of fixed descendants; the original body style is restored on unmount.
 */
function NarrowViewport ({ width, children }: { width: number, children: React.ReactNode }): React.ReactElement {
  React.useLayoutEffect(() => {
    const { style } = document.body
    const previous = style.cssText
    style.width = `${width}px`
    style.height = '100vh'
    style.transform = 'translateZ(0)'
    return () => { style.cssText = previous }
  }, [width])
  return <>{children}</>
}
const narrow = (width: number): NonNullable<StoryObj<typeof meta>['decorators']> => [
  (Story) => <NarrowViewport width={width}><Story /></NarrowViewport>
]
const ordersAtWidth: StoryObj<typeof meta> = { args: { orders: [{ ...orders[0], pCodeRef: 'T-81570480', updatedAt: '2026-12-04T10:00:00Z' }] } }
/** Panel constrained to 280 px (body is the containing block): toolbar wrap and card header at the narrowest width. */
export const Container280: StoryObj<typeof meta> = { ...ordersAtWidth, decorators: narrow(280) }
export const Container400: StoryObj<typeof meta> = { ...ordersAtWidth, decorators: narrow(400) }
export const Container320: StoryObj<typeof meta> = { ...ordersAtWidth, decorators: narrow(320) }
export const Container768: StoryObj<typeof meta> = { ...ordersAtWidth, decorators: narrow(768) }
