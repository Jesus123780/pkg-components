import type { Meta, StoryObj } from '@storybook/react'
import { Plan } from './index'

const meta: Meta<typeof Plan> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Presenta un plan comercial junto con la imagen de la tienda y los medios de pago admitidos.\n\n' +
          'Cada elemento de `paymentMethodCards` combina un nombre y un icono. Conecta `onRedirectTo` con la siguiente pantalla del proceso.'
      }
    }
  },
  component: Plan,
  title: 'organisms/Plan',
  args: {
  }
}

export default meta

type Story = StoryObj<typeof Plan>

export const PlanPrimary: Story = {
}
