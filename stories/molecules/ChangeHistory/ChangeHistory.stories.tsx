import type { Meta, StoryObj } from '@storybook/react'

import { ChangeHistory } from './index'

const meta: Meta<typeof ChangeHistory> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Al final de Configuración general, el propietario puede revisar qué ajuste cambió y comparar el valor anterior (`from`) con el nuevo (`to`). La lista respeta el orden de `entries`.\n\n' +
          'Conserva los mismos `id` al actualizar la lista para que solo se animen las entradas nuevas. Con `loading` se mantienen visibles los cambios ya recibidos. Usa `formatDate` para aplicar el formato de la tienda.\n\n' +
          '**Narrow** muestra cómo se acomodan las fechas y los textos largos en un panel estrecho.'
      }
    }
  },
  component: ChangeHistory,
  title: 'molecules/ChangeHistory'
}

export default meta
type Story = StoryObj<typeof ChangeHistory>

export const Primary: Story = {
  args: {
    entries: [
      { id: '1', label: 'Impuesto por defecto', group: 'Ventas', kind: 'updated', from: '0 %', to: '19 %', at: '2026-11-29T15:10:00Z' },
      { id: '2', label: 'Pie de ticket', group: 'Recibos', kind: 'created', to: '¡Gracias por tu compra!', at: '2026-11-29T14:02:00Z' },
      { id: '3', label: 'Redondeo del total', group: 'Ventas', kind: 'reset', at: '2026-11-28T20:45:00Z' }
    ]
  }
}

export const Empty: Story = { args: { entries: [] } }

export const Loading: Story = { args: { entries: [], loading: true } }

export const Narrow: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 360 }}><Story /></div>],
  args: {
    entries: [
      { id: '1', label: 'Descuento máximo permitido', group: 'Ventas', kind: 'updated', from: '10 %', to: '15 %', at: '2026-11-29T15:10:00Z' },
      { id: '2', label: 'Pie de ticket', group: 'Recibos e impresión', kind: 'created', to: '¡Gracias por tu compra! Recuerda guardar tu recibo digital.', at: '2026-11-29T14:02:00Z' },
      { id: '3', label: 'Imprimir al cerrar la venta', group: 'Recibos e impresión', kind: 'reset', at: '2026-11-28T20:45:00Z' }
    ]
  }
}
