import type { Meta, StoryObj } from '@storybook/react'
import { CharSalesMain } from './index'

const meta: Meta<typeof CharSalesMain> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Gráfico de línea para revisar la evolución mensual de ventas. El ejemplo recorre de enero a julio con una serie fija.\n\n' +
          'Cambia el ancho del lienzo para comprobar la adaptación del gráfico. Para presentar varias series configurables, consulta **TrendChart**.'
      }
    }
  },
  component: CharSalesMain,
  title: 'atoms/CharSalesMain',
  args: {

  }
}

export default meta

type Story = StoryObj<typeof CharSalesMain>

export const CharSalesMainComponent: Story = {
  args: {
  }
}
