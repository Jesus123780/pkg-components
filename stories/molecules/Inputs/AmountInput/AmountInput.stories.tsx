import type { Meta, StoryObj } from '@storybook/react'
import { AmountInput } from './index'

const meta: Meta<typeof AmountInput> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Campo para introducir importes. Usa una etiqueta que indique qué valor se solicita, por ejemplo «Importe recibido».\n\n' +
          'Prueba un importe con decimales y luego borra el campo. Distingue el estado vacío de un cero al validar el formulario.'
      }
    }
  },
  component: AmountInput,
  title: 'organisms/AmountInput',
  args: {
  }
}

export default meta

type Story = StoryObj<typeof AmountInput>

export const AmountInputPrimary: Story = {
  args: {
    label: 'Importe recibido'
  }
}
