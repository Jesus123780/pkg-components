import type { Meta, StoryObj } from '@storybook/react'

import { StatusHistoryCard } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Muestra las transiciones de estado, quién las realizó y cuándo ocurrieron. Entrega las transiciones en `items`.\n\n' +
          'Compara los ejemplos con roles y con más registros. Distingue **Empty** de **Failed** para ofrecer un reintento cuando falló la consulta.'
      }
    }
  },
  title: 'molecules/StatusHistoryCard',
  component: StatusHistoryCard,
  decorators: [(Story) => <div style={{ maxWidth: 520 }}><Story /></div>],
  args: {
    items: [
      { id: '2', fromStatusName: 'EN PREPARACIÓN', toStatusName: 'CONCLUIDA', movedBy: 'u1', movedByName: 'Ana Pérez', createdAt: '2026-12-04T12:10:00Z' },
      { id: '1', fromStatusName: 'PENDIENTE', toStatusName: 'EN PREPARACIÓN', movedBy: 'u2', movedByName: null, createdAt: '2026-12-04T11:58:00Z' }
    ]
  }
} satisfies Meta<typeof StatusHistoryCard>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const WithRoles: Story = {
  args: {
    onViewEmployee: () => {},
    items: [
      { id: '4', fromStatusName: 'LISTOS', toStatusName: 'CONCLUIDA', movedBy: 'u1', toStatusColor: '#ffffff', toStatusBackgroundColor: '#0a7d3b', fromStatusColor: '#7a4b00', fromStatusBackgroundColor: '#ffe7b3', movedByName: 'Ana Pérez', actor: { isOwner: true, employment: 'ACTIVE', employeeId: 'e1' }, createdAt: '2026-12-04T12:20:00Z' },
      { id: '3', fromStatusName: 'EN PREPARACIÓN', toStatusName: 'LISTOS', movedBy: 'u2', movedByName: 'Luis Gómez', actor: { isOwner: false, employment: 'ACTIVE', employeeId: 'e2' }, createdAt: '2026-12-04T12:10:00Z' },
      { id: '2', fromStatusName: 'PENDIENTE', toStatusName: 'EN PREPARACIÓN', movedBy: 'u3', movedByName: 'Eva Ruiz', actor: { isOwner: false, employment: 'SUSPENDED', employeeId: 'e3' }, createdAt: '2026-12-04T12:05:00Z' },
      { id: '1', fromStatusName: 'ESPERA', toStatusName: 'PENDIENTE', movedBy: 'u4', movedByName: 'Zoe Díaz', actor: { isOwner: false, employment: 'REVOKED', employeeId: null }, createdAt: '2026-12-04T12:00:00Z' }
    ]
  }
}
export const WithMore: Story = { args: { hasMore: true, totalRecords: 12, onLoadMore: () => {} } }
export const Empty: Story = { args: { items: [] } }
export const Loading: Story = { args: { items: [], loading: true } }
export const Failed: Story = { args: { items: [], error: 'No fue posible consultar el historial.', onRetry: () => {} } }
