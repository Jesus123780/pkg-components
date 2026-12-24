import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'
import { ScanResultCard } from './index'

const meta = {
  title: 'Molecules/ScanResultCard',
  component: ScanResultCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Resultado de la última lectura del escáner, sobre el visor y con la cámara encendida.

- **found**: producto con su cantidad en el carrito; «+» y «−» de 44 px. El número entra desde abajo al subir.
- **not_found**: el código no existe; ofrece crear el producto (si se pasa \`onCreate\`).
- **loading**: mientras se consulta el código.
- Entra desde abajo; usa una \`key\` por producto para que se anime al leer otro.
- Respeta \`prefers-reduced-motion\`.
        `
      }
    }
  },
  tags: ['autodocs']
} satisfies Meta<typeof ScanResultCard>

export default meta
type Story = StoryObj<typeof meta>

const Interactive = (): React.ReactElement => {
  const [quantity, setQuantity] = useState(1)
  return (
    <div style={{ maxWidth: 420 }}>
      <ScanResultCard
        status='found'
        name='Pepsi 400 ml'
        price='$ 3.500'
        note='12 disponibles'
        quantity={quantity}
        incrementBlocked={quantity >= 12 ? 'Sin más existencias' : null}
        onIncrement={() => { setQuantity(value => value + 1) }}
        onDecrement={() => { setQuantity(value => Math.max(0, value - 1)) }}
        onDismiss={() => undefined}
      />
    </div>
  )
}

export const Encontrado: Story = {
  args: { status: 'loading' },
  render: () => <Interactive />
}

export const NoEncontrado: Story = {
  args: { status: 'not_found', code: '23423423', onCreate: () => undefined, onDismiss: () => undefined }
}

export const Buscando: Story = {
  args: { status: 'loading', code: '7701234567897' }
}
