import type { Meta, StoryObj } from '@storybook/react'

import { InputFiles } from './index'

const meta: Meta<typeof InputFiles> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Selecciona archivos para adjuntarlos a una operación. Configura `allowedFileTypes` con los tipos admitidos y `limit` con la cantidad de archivos permitida.\n\n' +
          'Prueba añadir y retirar un archivo de ejemplo. Conecta `onChange` con la selección del formulario y `sendNotification` con los avisos de validación.'
      }
    }
  },
  component: InputFiles,
  title: 'organisms/InputFiles'
}

export default meta
type Story = StoryObj<typeof InputFiles>

export const Primary: Story = {
  args: {
    limit: 1
  }
}
