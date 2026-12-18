import type { Meta, StoryObj } from '@storybook/react'
import { CardOrderView } from './index'

const meta: Meta<typeof CardOrderView> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Resume una orden con la empresa, la fecha y el importe. Usa `comments` y `avatars` para mostrar el contexto del equipo.\n\n' +
          'Abre las opciones de la tarjeta para encontrar «Imprimir». Conecta `onPrint` con la acción de impresión de la orden seleccionada.'
      }
    }
  },
  component: CardOrderView,
  title: 'organisms/CardOrderView'
}
export default meta
type Story = StoryObj<typeof CardOrderView>

const sampleData = {
  title: 'Pedido para recoger',
  company: 'Café del Parque',
  amount: '$523,121',
  date: new Date().toLocaleString(),
  comments: 12,
  avatars: [
    'https://randomuser.me/api/portraits/men/32.jpg',
    'https://randomuser.me/api/portraits/women/45.jpg'
  ],
  logo: 'https://cdn-icons-png.flaticon.com/512/5968/5968705.png'
}

export const Primary: Story = {
  args: {
    ...sampleData
  }
}
