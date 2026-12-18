import type { Meta, StoryObj } from '@storybook/react'
import { OperationStatus } from './index'

const meta: Meta<typeof OperationStatus> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Comunica el resultado de una operación y el siguiente paso. Usa `reference` para identificarla y `facts` para resumir los datos relevantes.\n\n' +
          'Compara **Unknown Outcome**, **Recoverable** y **Rejected**. Cuando el resultado está pendiente de confirmación, ofrece consultar el estado antes de repetir la operación.'
      }
    }
  },
  title: 'molecules/OperationStatus',
  component: OperationStatus
}
export default meta
type Story = StoryObj<typeof OperationStatus>

/** Respuesta perdida tras enviar el cobro: no se sabe si quedó registrado. */
export const UnknownOutcome: Story = {
  args: {
    tone: 'unknown',
    title: 'No sabemos si el cobro quedó registrado',
    reference: 'T-60981564',
    description: <p>No vuelvas a cobrar. Verifica el cobro anterior antes de continuar.</p>,
    facts: [
      { label: '¿Se registró el dinero?', value: 'Sin confirmar', tone: 'review' },
      { label: '¿Existe la venta?', value: 'Sin confirmar', tone: 'review' },
      { label: '¿El carrito sigue disponible?', value: 'Sí', tone: 'success' }
    ],
    actions: <button type='button'>Verificar cobro anterior</button>
  }
}

/** Rechazo corregible: inventario insuficiente. */
export const Recoverable: Story = {
  args: {
    tone: 'warning',
    title: 'No hay inventario suficiente',
    description: <p>Ajusta las cantidades y vuelve a cobrar.</p>,
    facts: [
      { label: '¿Se registró el dinero?', value: 'No', tone: 'failed' },
      { label: '¿El carrito sigue disponible?', value: 'Sí', tone: 'success' }
    ]
  }
}

export const Rejected: Story = {
  args: {
    tone: 'danger',
    title: 'La caja se cerró durante la venta',
    description: <p>Abre una caja para registrar la venta. El carrito se conserva.</p>
  }
}
