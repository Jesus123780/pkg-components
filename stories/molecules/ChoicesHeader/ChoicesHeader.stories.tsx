import { ChoicesHeader } from './index'
import type { Meta, StoryObj } from '@storybook/react'

const meta: Meta<typeof ChoicesHeader> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Encabeza un grupo de opciones de producto. Describe en `description` cuántas opciones puede elegir el cliente y utiliza `label` para una indicación breve.\n\n' +
          'En una vista de administración, conecta `handleEdit` y `handleDelete` para gestionar el grupo. Prueba las acciones con `edit` y `deleting`.'
      }
    }
  },
  title: 'molecules/ChoicesHeader',
  component: ChoicesHeader
}

export default meta

type Story = StoryObj<typeof ChoicesHeader>

export const Default: Story = {
  args: { title: 'Salsas', label: 'Opcional', description: 'Elige hasta dos salsas.' }
}
