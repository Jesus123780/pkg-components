import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { ImageQRCode } from './index'

const DESCRIPTION = `
Código QR en SVG (\`qrcode.react\`) que se adapta a su contenedor: ocupa el ancho/alto disponible hasta \`size\` (se reajusta con \`ResizeObserver\`).

- \`value\`: texto o URL a codificar. Vacío o solo espacios: no renderiza nada.
- \`size\`: tamaño máximo en px (100).
- \`level\`: corrección de errores \`L\` (7 %), \`M\` (15 %), \`Q\` (25 %, por defecto), \`H\` (30 %). Con logo central usa \`Q\` o \`H\`.
- \`marginSize\`: zona de silencio en módulos; déjala si el QR va sobre fondos de color.
- Logo: \`withImage\` activa \`innerImg\` (por defecto \`/images/3dstore.png\`) de \`imageSize\` px; \`excavateImage\` limpia los módulos detrás del logo.
- Colores fijos (negro sobre blanco) para que siga siendo legible en modo oscuro.
- Accesibilidad: el SVG no tiene nombre; acompáñalo de un texto o enlace con el mismo destino.
`

const meta: Meta<typeof ImageQRCode> = {
  component: ImageQRCode,
  title: 'molecules/ImageQRCode',
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { size: 160, value: 'https://mitienda.example/menu', level: 'Q', withImage: false },
  argTypes: {
    value: { control: 'text', description: 'Contenido del QR.' },
    size: { control: { type: 'range', min: 64, max: 320, step: 8 }, table: { defaultValue: { summary: '100' } } },
    level: { control: 'inline-radio', options: ['L', 'M', 'Q', 'H'], table: { defaultValue: { summary: 'Q' } } },
    marginSize: { control: { type: 'range', min: 0, max: 6, step: 1 } },
    withImage: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    innerImg: { control: 'text', table: { defaultValue: { summary: '/images/3dstore.png' } } },
    imageSize: { control: { type: 'range', min: 16, max: 80, step: 2 }, table: { defaultValue: { summary: '60' } } },
    excavateImage: { control: 'boolean', table: { defaultValue: { summary: 'true' } } }
  },
  decorators: [(StoryFn) => <div style={{ width: 200, height: 200 }}><StoryFn /></div>]
}

export default meta

type Story = StoryObj<typeof ImageQRCode>

export const GridTemplate: Story = {}

/** Con logo central y corrección alta. */
export const WithLogo: Story = { args: { withImage: true, level: 'H', imageSize: 36 } }

/** Zona de silencio para fondos de color. */
export const WithMargin: Story = {
  args: { marginSize: 4 },
  decorators: [(StoryFn) => <div style={{ width: 200, height: 200, background: '#ea1d2c', padding: 8 }}><StoryFn /></div>]
}

export const ErrorCorrectionLevels: Story = {
  decorators: [],
  render: (args) => (
    <div style={{ display: 'flex', gap: 16 }}>
      {(['L', 'M', 'Q', 'H'] as const).map((level) => (
        <div key={level} style={{ display: 'grid', justifyItems: 'center', gap: 6, width: 110, flex: '0 0 110px', height: 130, fontSize: 12 }}>
          <div style={{ width: 110, height: 110 }}><ImageQRCode {...args} level={level} /></div>
          Nivel {level}
        </div>
      ))}
    </div>
  )
}

/** Contenedor pequeño: el QR se reduce al espacio disponible. */
export const FitsContainer: Story = { decorators: [(StoryFn) => <div style={{ width: 80, height: 80 }}><StoryFn /></div>] }

/** Valor vacío: no renderiza; al escribir aparece. */
export const EmptyValue: Story = {
  render: function Render (args) {
    const [value, setValue] = useState('')
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <input aria-label='Contenido del QR' placeholder='Escribe una URL' value={value} onChange={(event) => { setValue(event.target.value) }} />
        <div style={{ width: 160, height: 160, border: '1px dashed #ccc' }}><ImageQRCode {...args} value={value} /></div>
      </div>
    )
  },
  decorators: []
}

/** Pago por transferencia en el comprobante. */
export const PaymentQR: Story = {
  decorators: [],
  render: (args) => (
    <figure style={{ margin: 0, display: 'grid', justifyItems: 'center', gap: 8, width: 200, padding: 16, border: '1px solid #eee', borderRadius: 12 }}>
      <div style={{ width: 160, height: 160 }}><ImageQRCode {...args} value='https://pagos.example/t/T-96491141' /></div>
      <figcaption style={{ fontSize: 13, textAlign: 'center' }}>Escanea para pagar <strong>$ 46.580</strong></figcaption>
    </figure>
  )
}
