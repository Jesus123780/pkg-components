import type { Meta, StoryObj } from '@storybook/react'
import { PaymentAlert } from './index'

const meta: Meta<typeof PaymentAlert> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Destaca una indicación breve durante el pago. Pasa el mensaje en `text`.\n\n' +
          'Compara las variantes de cada paso. El mensaje debe indicar qué necesita hacer la persona en el punto actual del cobro.'
      }
    }
  },
  component: PaymentAlert,
  title: 'molecules/PaymentAlert'
}

export default meta
type Story = StoryObj<typeof PaymentAlert>

export const Primary: Story = {
  args: {
    text: 'Disfruta de tu periodo de prueba, Quedan 7 día(s) de prueba gratuita.'
  }
}

export const StepTwo: Story = {
  args: {
    text: 'Disfruta de tu periodo de prueba, Quedan 7 día(s) de prueba gratuita.'
  }
}

export const StepEnd: Story = {
  args: {
    text: 'Disfruta de tu periodo de prueba, Quedan 7 día(s) de prueba gratuita.'
  }
}
