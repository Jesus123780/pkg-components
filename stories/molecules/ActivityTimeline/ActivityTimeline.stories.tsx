import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'

import { ActivityTimeline } from './index'

const meta = {
  title: 'Molecules/ActivityTimeline',
  component: ActivityTimeline,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Línea de tiempo vertical para el historial corto de un documento (movimientos de inventario, cambios de estado).

- Marcador con icono y tono semántico de \`StatusTag\`.
- \`aside\` para la cantidad o el monto; \`action\` para un enlace contextual (kardex, documento).
- Es una lista ordenada con nombre accesible; el orden lo define el consumidor.
        `
      }
    }
  },
  tags: ['autodocs'],
  args: {
    label: 'Movimientos de inventario',
    items: [
      { id: '1', icon: 'IconInventory', tone: 'success', title: 'Entrada por recepción #1', meta: 'Postobom personal 1.4 · 19/12/2026 12:18 p. m.', aside: '+10' },
      { id: '2', icon: 'IconArrowLeft', tone: 'refunded', title: 'Devolución al proveedor #1', meta: 'Producto dañado', aside: '−2', action: <a href='#kardex'>Ver kardex</a> }
    ]
  }
} satisfies Meta<typeof ActivityTimeline>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Compacta: Story = { args: { density: 'compact' } }
