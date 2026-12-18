import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Barcode } from './index'

const DESCRIPTION = `
Código de barras **Code 128** en SVG, legible por lectores tipo pistola y apto para impresión (bordes nítidos y zona de silencio de 10 módulos).

## Codificación
- Valores **numéricos de longitud par** (SKU, EAN internos) usan el set C: barras más cortas.
- Cualquier otro texto ASCII imprimible usa el set B.
- Con valor vacío o caracteres fuera de ASCII (tildes, ñ, emojis) **no renderiza nada**: valida antes de imprimir.

## Props
- \`height\`: alto de las barras en px (40). \`moduleWidth\`: ancho del módulo más estrecho (1,4 px); súbelo para impresoras térmicas o lectores lejanos.
- \`showValue\`: muestra el texto bajo las barras (por defecto sí).
- Accesibilidad: es una imagen con nombre «Código de barras {valor}».
`

const meta: Meta<typeof Barcode> = {
  title: 'atoms/Barcode',
  component: Barcode,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { value: '7701234567890', height: 40, moduleWidth: 1.4, showValue: true },
  argTypes: {
    value: { control: 'text', description: 'Texto a codificar (ASCII imprimible).' },
    height: { control: { type: 'range', min: 20, max: 120, step: 2 }, table: { defaultValue: { summary: '40' } } },
    moduleWidth: { control: { type: 'range', min: 0.8, max: 4, step: 0.2 }, table: { defaultValue: { summary: '1.4' } } },
    showValue: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    className: { control: 'text' }
  }
}

export default meta
type Story = StoryObj<typeof Barcode>

/** Numérico de longitud impar: set B. */
export const Default: Story = {}

/** Numérico par: set C, más compacto. */
export const NumericEven: Story = { args: { value: '12345678' } }

/** Alfanumérico: SKU interno. */
export const Alphanumeric: Story = { args: { value: 'SKU-HAMB-001' } }

/** Código de venta para el comprobante. */
export const SaleCode: Story = { args: { value: 'T-96491141', height: 48 } }

export const WithoutValue: Story = { args: { showValue: false } }

/** Etiqueta grande para impresión. */
export const LargePrint: Story = { args: { value: '7701234567890', height: 80, moduleWidth: 2.4 } }

/** Caracteres no ASCII: no renderiza (el contenedor queda vacío). */
export const InvalidValue: Story = {
  args: { value: 'Café ñ' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 8, fontSize: 13 }}>
      <div style={{ minHeight: 20, border: '1px dashed #ccc', padding: 8 }}><Barcode {...args} /></div>
      «{args.value}» contiene caracteres fuera de ASCII: el componente devuelve null.
    </div>
  )
}

/** Etiquetas de productos para imprimir. */
export const ProductLabels: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, max-content)', gap: 16 }}>
      {[
        { name: 'Hamburguesa', value: '7701000000011' },
        { name: 'Gaseosa 400 ml', value: '7702000000022' },
        { name: 'Papas medianas', value: 'PAP-M-03' }
      ].map((item) => (
        <div key={item.value} style={{ width: 'auto', border: '1px solid #ddd', borderRadius: 6, padding: 8, textAlign: 'center', fontSize: 12 }}>
          <strong style={{ display: 'block' }}>{item.name}</strong>
          <Barcode {...args} value={item.value} height={36} />
        </div>
      ))}
    </div>
  )
}
