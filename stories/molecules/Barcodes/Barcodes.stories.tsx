import type { Meta, StoryObj } from '@storybook/react'
import { BarCodes } from './index'

const meta: Meta<typeof BarCodes> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Dibuja un código de barras a partir de `value` y `format`. Conserva como texto los identificadores que empiezan por cero.\n\n' +
          'Prueba el valor con el formato que usa tu lector y deja espacio libre a ambos lados del código.'
      }
    }
  },
  component: BarCodes,
  title: 'molecules/BarCodes',
  argTypes: {
    value: { control: 'text' }
  },
  args: {
    value: 'info'
  }
}

export default meta
type Story = StoryObj<typeof BarCodes>

export const BarCodesMain: Story = {
  args: {
    value: 'info'
  }
}
