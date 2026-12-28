import type { Meta, StoryObj } from '@storybook/react'

import { LinkedText } from './index'

const meta: Meta<typeof LinkedText> = {
  tags: ['autodocs'],
  title: 'atoms/LinkedText',
  component: LinkedText,
  parameters: { docs: { description: { component: 'Mensaje con un enlace en su lugar. Lo usan `Toast` y `AlertInfo` mediante su propiedad `link`.' } } },
  args: { text: 'Para anularla usa «Cancelar venta».', link: { text: 'Cancelar venta', href: '/' } }
}

export default meta
type Story = StoryObj<typeof LinkedText>

export const DentroDelMensaje: Story = { name: 'Dentro del mensaje' }
export const AlFinal: Story = { name: 'Al final', args: { text: 'Pedido guardado.', link: { text: 'Ver pedido', href: '/' } } }
