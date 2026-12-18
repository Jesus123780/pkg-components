import React, { useState } from 'react'
import { fn } from '@storybook/test'
import type { Meta, StoryObj } from '@storybook/react'
import { BarcodeScanner } from './index'

const meta: Meta<typeof BarcodeScanner> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Lee códigos de barras o QR con la cámara. Elige `mode="barcode"` o `mode="qr"` y procesa la lectura en `onScan`.\n\n' +
          'Inicia el ejemplo para solicitar acceso a la cámara. Si no está disponible, usa una imagen local. Activa `continuous` cuando quieras registrar varias lecturas seguidas.'
      }
    }
  },
  component: BarcodeScanner,
  title: 'organisms/BarcodeScanner',
  args: { continuous: false, onScan: fn() },
  argTypes: {
    mode: { control: 'radio', options: ['barcode', 'qr'], description: 'Formato de lectura.' },
    continuous: { control: 'boolean', description: 'Permite nuevas lecturas del mismo código tras la pausa interna.' }
  },
  render: function ScannerExample (args) {
    const [started, setStarted] = useState(false)
    return (
      <>
        <button type='button' onClick={() => setStarted(!started)}>
          {started ? 'Detener lector' : 'Iniciar lector'}
        </button>
        {started && <BarcodeScanner {...args} />}
      </>
    )
  }
}
export default meta
type Story = StoryObj<typeof BarcodeScanner>

export const BarcodeScannerPrimary: Story = {
  name: 'Código de barras',
  args: { mode: 'barcode' }
}

export const BarcodeScannerSecondary: Story = {
  name: 'Código QR',
  args: { mode: 'qr' }
}
