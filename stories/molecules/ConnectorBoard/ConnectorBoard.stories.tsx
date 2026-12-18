import type { Meta, StoryObj } from '@storybook/react'

import { ConnectorBoardExample } from './index'

const meta: Meta<typeof ConnectorBoardExample> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Ejemplo de un tablero con conexiones entre elementos. Observa cómo se enlazan los puntos de origen y destino.\n\n' +
          'Usa **Recalc Lines** para volver a calcular las líneas cuando cambie la posición de los elementos.'
      }
    }
  },
  component: ConnectorBoardExample,
  title: 'Molecules/ConnectorBoardExample'
}

export default meta
type Story = StoryObj<typeof ConnectorBoardExample>

export const Primary: Story = {
  args: {
  }
}
