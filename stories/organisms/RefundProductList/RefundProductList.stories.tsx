import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { orderProductFixtures as fixtures } from '../OrderProductDetail/fixtures'
import type { OrderProductLine } from '../OrderProductDetail'
import { RefundProductList } from './RefundProductList'
import type { RefundLineState, RefundProductListProps } from './types'

const noop = (): void => {}

const burger: OrderProductLine = { ...fixtures.withExtras, id: 'sc-burger', name: 'Bandeja 3 carnes', quantity: 3 }
const juice: OrderProductLine = { ...fixtures.simple, id: 'sc-juice', name: 'Jugo natural', quantity: 2, extras: [] }
const soup: OrderProductLine = { ...fixtures.withDiscount, id: 'sc-soup', name: 'Sopa del día', quantity: 4 }

const line = (id: string, overrides: Partial<RefundLineState> = {}): RefundLineState => ({
  shoppingCartId: id, soldQuantity: 3, returnedQuantity: 0, pendingQuantity: 0, remainingQuantity: 3, refundableMinor: '5300000', ...overrides
})

const dispositionOptions = [{ value: 'RESTOCK', label: 'Volver al inventario' }, { value: 'WASTE', label: 'Merma' }]

/** Keeps selection and dispositions in story state so the controls are interactive. */
function Stateful (props: Omit<RefundProductListProps, 'onChangeQuantity'> & { withDispositions?: boolean }): React.ReactElement {
  const { withDispositions = false, ...rest } = props
  const [selection, setSelection] = useState(rest.selection)
  const [disposition, setDisposition] = useState<Record<string, string>>({})
  return (
    <RefundProductList
      {...rest}
      selection={selection}
      onChangeQuantity={(id, quantity) => { setSelection(previous => ({ ...previous, [id]: quantity })) }}
      dispositions={withDispositions ? { value: disposition, options: dispositionOptions, onChange: (id, value) => { setDisposition(previous => ({ ...previous, [id]: value })) } } : undefined}
    />
  )
}

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Permite elegir las unidades de una venta que se van a devolver. Relaciona `products` con las líneas de devolución en `lines` y conserva la selección en el padre.\n\n' +
          'Compara los productos parcialmente devueltos, agotados y pendientes. Revisa los ejemplos sin coincidencia para detectar líneas que ya no se pueden asociar al producto original.'
      }
    }
  },
  title: 'organisms/RefundProductList',
  component: Stateful,
  args: { products: [burger], lines: { 'sc-burger': line('sc-burger') }, selection: {}, mode: 'SELECTED', currency: 'COP', onOpenProduct: noop, onOpenExtra: noop },
  decorators: [Story => <div style={{ maxWidth: 720, padding: 16, background: '#fff' }}><Story /></div>]
} satisfies Meta<typeof Stateful>
export default meta

type Story = StoryObj<typeof meta>

export const Normal: Story = {}
export const PartiallyReturned: Story = { args: { lines: { 'sc-burger': line('sc-burger', { returnedQuantity: 1, remainingQuantity: 2, refundableMinor: '3533333' }) }, selection: { 'sc-burger': 1 } } }
export const Exhausted: Story = { args: { lines: { 'sc-burger': line('sc-burger', { returnedQuantity: 3, remainingQuantity: 0, refundableMinor: '0' }) } } }
export const Pending: Story = { args: { lines: { 'sc-burger': line('sc-burger', { pendingQuantity: 2, remainingQuantity: 1, blockedReason: 'PENDING_REFUND', blockedMessage: 'Hay una solicitud pendiente de aprobación para 2 unidades.' }) } } }
export const Unmatched: Story = { args: { products: [burger, juice], lines: { 'sc-burger': line('sc-burger') } } }
export const OrphanRefundLine: Story = { args: { lines: { 'sc-burger': line('sc-burger'), 'sc-ghost': line('sc-ghost') } } }
export const ExtrasList: Story = { args: { variant: 'detailed', withDispositions: true } }
export const FullRemaining: Story = {
  args: {
    mode: 'FULL_REMAINING',
    products: [burger, soup],
    lines: { 'sc-burger': line('sc-burger', { returnedQuantity: 1, remainingQuantity: 2 }), 'sc-soup': line('sc-soup', { soldQuantity: 4, remainingQuantity: 4 }) },
    selection: { 'sc-burger': 2, 'sc-soup': 4 }
  }
}
export const ManyProducts: Story = {
  args: {
    products: [burger, juice, soup],
    lines: { 'sc-burger': line('sc-burger'), 'sc-juice': line('sc-juice', { soldQuantity: 2, returnedQuantity: 2, remainingQuantity: 0 }), 'sc-soup': line('sc-soup', { soldQuantity: 4, remainingQuantity: 4, blockedReason: 'NOT_REFUNDABLE' }) },
    withDispositions: true
  }
}
/** Review of the three states side by side: one line selected (accent + "N a devolver"), one exhausted, one pending. */
export const SelectionStates: Story = {
  args: {
    products: [burger, juice, soup],
    lines: {
      'sc-burger': line('sc-burger', { soldQuantity: 5, returnedQuantity: 1, remainingQuantity: 4, refundableMinor: '7066666' }),
      'sc-juice': line('sc-juice', { soldQuantity: 2, returnedQuantity: 2, remainingQuantity: 0, refundableMinor: '0' }),
      'sc-soup': line('sc-soup', { soldQuantity: 4, pendingQuantity: 4, remainingQuantity: 0, blockedReason: 'PENDING_REFUND' })
    },
    selection: { 'sc-burger': 2 }
  }
}
/** RESTOCK disabled on one line (no inventory): option disabled, hint visible; the current value stays and is flagged. */
export const RestockBlocked: Story = {
  args: {
    products: [burger, juice],
    lines: {
      'sc-burger': line('sc-burger', { disabledDispositions: ['RESTOCK'], dispositionHint: 'Este producto no está en el inventario: el dinero se devuelve, elige otro destino.' }),
      'sc-juice': line('sc-juice', { soldQuantity: 2, remainingQuantity: 2, disabledDispositions: ['RESTOCK'], dispositionHint: 'Este producto no gestiona stock: elige otro destino.' })
    },
    selection: { 'sc-burger': 1, 'sc-juice': 1 },
    withDispositions: true
  }
}
/** Long names, large quantities and amounts: nothing overflows and the money never wraps. */
export const LongNamesAndLargeAmounts: Story = {
  args: {
    products: [{ ...burger, name: 'Hamburguesa artesanal de la casa con queso doble, tocineta ahumada y salsa especial de la abuela', id: 'sc-burger' }],
    lines: { 'sc-burger': line('sc-burger', { soldQuantity: 12500, returnedQuantity: 2500, pendingQuantity: 1000, remainingQuantity: 9000, refundableMinor: '98765432100', disabledDispositions: ['RESTOCK'], dispositionHint: 'Este producto no gestiona stock: elige otro destino.' }) },
    selection: { 'sc-burger': 1234 },
    withDispositions: true
  }
}
export const Disabled: Story = { args: { disabled: true, selection: { 'sc-burger': 1 } } }

/** The same refund list at the container widths it must survive. */
export const ContainerWidths: Story = {
  render: args => (
    <div style={{ display: 'grid', gap: 24 }}>
      {[280, 337, 480, 768].map(width => (
        <section key={width} style={{ width, maxWidth: '100%', border: '1px dashed #bbb', padding: 12 }} aria-label={`Contenedor de ${width}px`}>
          <small style={{ display: 'block', marginBottom: 8 }}>{width}px</small>
          <Stateful {...args} products={[burger, juice]} lines={{ 'sc-burger': line('sc-burger', { returnedQuantity: 1, pendingQuantity: 1, remainingQuantity: 1 }) }} withDispositions />
        </section>
      ))}
    </div>
  ),
  decorators: [Story => <div style={{ width: 900 }}><Story /></div>]
}
