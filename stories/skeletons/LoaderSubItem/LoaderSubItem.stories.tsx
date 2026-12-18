import type { Meta, StoryObj } from '@storybook/react'
import { LoaderSubItem } from './index'

const meta: Meta<typeof LoaderSubItem> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Marcador de carga de los elementos secundarios de una lista.\n\n' +
          'Muéstralo mientras se consultan las opciones de un producto y reemplázalo por los datos o por el estado vacío al finalizar.'
      }
    }
  },
  component: LoaderSubItem,
  title: 'skeletons/LoaderSubItem'
}

export default meta
type Story = StoryObj<typeof LoaderSubItem>

export const LoaderSubItemMain: Story = {
}
