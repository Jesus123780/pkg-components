import type { Meta, StoryObj } from '@storybook/react'
import { ModalDetailOrder } from './index'
import { mockDataOrder } from './mockData'

const meta: Meta<typeof ModalDetailOrder> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Contenedor del detalle de una orden basado en **AwesomeModal**. `open` determina si está visible.\n\n' +
          'Conecta `onHide` con el estado de apertura. La historia muestra la estructura del diálogo con contenido de ejemplo.'
      }
    }
  },
  component: ModalDetailOrder,
  title: 'atoms/ModalDetailOrder',
  args: {

  }
}

export default meta

type Story = StoryObj<typeof ModalDetailOrder>

export const ModalDetailOrderComponent: Story = {
  args: {
    ...mockDataOrder
  }
}
