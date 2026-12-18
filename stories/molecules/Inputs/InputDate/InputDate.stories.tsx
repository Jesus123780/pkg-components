import type { Meta, StoryObj } from '@storybook/react'
import { InputDate } from './index'

const meta: Meta<typeof InputDate> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Selecciona una fecha o un intervalo con `withRange`. Usa `minDate` y `maxDate` para acotar el calendario.\n\n' +
          'Prueba el límite inicial y el final. Activa `showClearButton` y conecta `onCleanValue` para sincronizar el borrado con el formulario.'
      }
    }
  },
  component: InputDate,
  title: 'molecules/InputDate',
  args: {
  }
}

export default meta

type Story = StoryObj<typeof InputDate>

export const InputDatePrimary: Story = {
  args: {
    label: 'Fecha de entrega',
    withRange: false
  }
}
