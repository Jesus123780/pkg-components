import type { Meta, StoryObj } from '@storybook/react'
import { fn } from '@storybook/test'

import { ActionSummary } from './index'

const meta = {
  title: 'molecules/ActionSummary',
  component: ActionSummary,
  tags: ['autodocs'],
  args: {
    label: 'Entregas pendientes',
    icon: 'IconDelivery',
    title: '4 órdenes por recibir',
    description: 'Registra las unidades que llegaron en cada entrega.',
    actions: [
      { id: 'approved', label: 'Por recibir', count: 3, pressed: false, onClick: fn() },
      { id: 'partial', label: 'Parcial', count: 1, icon: 'IconPartialReceipt', pressed: true, onClick: fn() },
      { id: 'late', label: 'Con retraso', count: 1, icon: 'IconCalendarAlert', urgent: true, pressed: false, onClick: fn() }
    ]
  }
} satisfies Meta<typeof ActionSummary>
export default meta
type Story = StoryObj<typeof meta>
export const Filtros: Story = {}
export const Enlace: Story = {
  args: {
    tone: 'attention',
    icon: 'IconCalendarAlert',
    title: '1 entrega con retraso',
    description: 'Confirma la fecha de entrega con el proveedor.',
    actions: [{ id: 'open', label: 'Ver orden', onClick: fn() }]
  }
}
