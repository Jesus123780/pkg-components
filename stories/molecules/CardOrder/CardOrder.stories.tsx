import type { Meta, StoryObj } from '@storybook/react'

import { CardOrder } from './index'

const meta: Meta<typeof CardOrder> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Resume un pedido entrante. `pCodeRef` identifica la orden y `handleViewOrder` recibe esa referencia al consultar el detalle.\n\n' +
          'Para mostrar el tiempo de entrega, combina la fecha de creación `pDatCre` con `deliveryTimeMinutes`. Deja los minutos en `null` cuando no haya una estimación.'
      }
    }
  },
  component: CardOrder,
  title: 'Molecules/CardOrder'
}

export default meta
type Story = StoryObj<typeof CardOrder>

export const Primary: Story = {
  args: {
  }
}
