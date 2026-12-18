import type { Meta, StoryObj } from '@storybook/react'

import { CardSetup } from './index'

const meta: Meta<typeof CardSetup> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Presenta una tarea de configuración con título, descripción y una acción.\n\n' +
          'Usa `buttonText` para indicar el siguiente paso, por ejemplo «Configurar horarios». Conecta `onClick` con la navegación o la apertura del formulario.'
      }
    }
  },
  component: CardSetup,
  title: 'Molecules/CardSetup'
}

export default meta
type Story = StoryObj<typeof CardSetup>

export const Primary: Story = {
  args: {
    title: 'Horario comercial',
    description: 'Registra el horario y los días comerciales de tu restaurante.'
  }
}
