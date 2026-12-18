import { type Meta, type StoryObj } from '@storybook/react'
import { MessageNotices } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Presenta avisos de actividad con remitente, mensaje y hora. Una referencia de venta permite consultar la operación relacionada.\n\n' +
          'Usa `onViewSale` para abrir la venta y `onDismiss` para retirar un aviso. Mantén un identificador estable por notificación.'
      }
    }
  },
  title: 'organisms/MessageNotices',
  component: MessageNotices,
  args: {
    onDismiss: () => undefined,
    onViewSale: () => undefined,
    notices: [
      { id: 'm1', sender: 'Ana Pérez', detail: '300 999 8877', text: 'Hola, ¿mi pedido T-61449539 ya salió?', time: '10:42 a. m.', sale: { code: 'T-61449539', state: 'found', summary: ['John Doe · $ 45.000', 'Concluida'] } },
      { id: 'm2', sender: '300 111 2233', text: 'Nota de voz', time: '10:40 a. m.' },
      { id: 'm3', sender: 'Carlos', detail: null, text: 'Tengo el ticket T-00000001', time: '10:39 a. m.', sale: { code: 'T-00000001', state: 'missing', reason: 'No encontramos la venta T-00000001 en este comercio.' } }
    ]
  }
} satisfies Meta<typeof MessageNotices>

export default meta
type Story = StoryObj<typeof meta>

export const ConVenta: Story = { name: 'Con venta' }
