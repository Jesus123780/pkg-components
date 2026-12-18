import type { Meta, StoryObj } from '@storybook/react'

import type { FinancialActivityEntry } from '../FinancialActivityList'
import { FinancialHistoryCard } from './index'

const base: FinancialActivityEntry = {
  id: 'a',
  kind: 'REFUND_COMPLETED',
  scope: 'PARTIAL',
  cancellation: false,
  saleReference: 'T-68099307',
  amountMinor: '1800000',
  methodName: 'Efectivo',
  occurredAt: '2026-12-04T15:20:00Z',
  actorName: 'Ana Pérez',
  reason: 'Producto en mal estado'
}
const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Reúne la creación de una venta y los movimientos posteriores de `items`. Usa `createdAt` para ubicar el inicio del historial.\n\n' +
          'Compara un reembolso pendiente con uno completado. Revisa **Empty**, **Loading** y **Narrow** para distinguir la ausencia de movimientos, la espera y la falta de espacio.'
      }
    }
  },
  title: 'molecules/FinancialHistoryCard',
  component: FinancialHistoryCard,
  args: { createdAt: '2026-12-04T11:56:00Z', items: [base] },
  decorators: [(Story) => <div style={{ maxWidth: 520 }}><Story /></div>]
} satisfies Meta<typeof FinancialHistoryCard>
export default meta
type Story = StoryObj<typeof meta>
export const WithMovements: Story = {
  args: {
    items: [
      { ...base, id: 'p', kind: 'REFUND_PENDING', scope: null, occurredAt: '2026-12-04T16:00:00Z', reason: '' },
      base,
      { ...base, id: 'r', kind: 'REFUND_REJECTED', scope: null, occurredAt: '2026-12-04T13:00:00Z', reason: 'Fuera de plazo' }
    ]
  }
}
export const Single: Story = {}
export const Empty: Story = { args: { items: [] } }
export const Loading: Story = { args: { items: [], loading: true } }
export const Narrow: Story = { decorators: [(Story) => <div style={{ width: 280 }}><Story /></div>] }
