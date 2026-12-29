import { fn } from '@storybook/test'
import { type Meta, type StoryObj } from '@storybook/react'
import { FloatingScanButtons } from './index'

const meta: Meta<typeof FloatingScanButtons> = {
  title: 'organisms/FloatingScanButtons',
  component: FloatingScanButtons,
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 240 },
      description: { component: 'Accesos flotantes a los lectores QR y de códigos de barras. Usa `showQR` y `showBarcode` para decidir qué accesos se ofrecen. El ejemplo registra en Actions qué lector se solicitó sin activar la cámara.' }
    }
  }
}

export default meta

type Story = StoryObj<typeof FloatingScanButtons>

export const Default: Story = {
  args: {
    onOpenQRModal: fn(),
    onOpenBarcodeModal: fn()
  }
}

export const ConVerificacionDePagos: Story = {
  args: {
    ...Default.args,
    onOpenPayments: fn()
  }
}
