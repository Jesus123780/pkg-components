import type { Meta, StoryObj } from '@storybook/react'

import { ChangeHistory } from './index'

const meta: Meta<typeof ChangeHistory> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Explica qué cambió en una configuración. Cada entrada de `entries` identifica el campo y sus valores anterior y nuevo mediante `from` y `to`.\n\n' +
          'Compara la lista con **Empty**. Usa `loading` durante la consulta y `formatDate` para aplicar el formato de fecha de la tienda.'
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
