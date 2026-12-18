import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Paragraph } from './index'

const DESCRIPTION = `
Párrafo (\`<p>\`) con tamaño, color y peso del sistema tipográfico.

- \`size\`: \`sm\`, \`md\` (por defecto), \`lg\`. Los valores \`xs\`, \`xl\` y \`xxl\` están en el tipo pero **no tienen estilos**: se comportan como el tamaño heredado.
- \`color\`: \`default\`, \`primary\` (marca) o \`back\`.
- \`weight\`: \`hairline\`, \`thin\`, \`light\`, \`normal\` (por defecto), \`medium\`, \`semibold\`, \`bold\`, \`extrabold\`, \`black\`.
- \`className\` añade clases; \`styles\` (no \`style\`) aplica estilos en línea; \`props\` reenvía atributos al \`<p>\` (\`id\`, \`aria-*\`).
- Los atributos HTML pasados directamente (p. ej. \`style\`, \`id\`) **se ignoran**: usa \`styles\` y \`props\`.
- Para jerarquías de texto más completas usa \`Text\`.
`

const meta: Meta<typeof Paragraph> = {
  title: 'atoms/Paragraph',
  component: Paragraph,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DESCRIPTION } } },
  args: { children: 'El pedido se entregará en aproximadamente 30 minutos.', size: 'md', color: 'default', weight: 'normal' },
  argTypes: {
    children: { control: 'text' },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'], table: { defaultValue: { summary: 'md' } } },
    color: { control: 'inline-radio', options: ['default', 'primary', 'back'], table: { defaultValue: { summary: 'default' } } },
    weight: {
      control: 'select',
      options: ['hairline', 'thin', 'light', 'normal', 'medium', 'semibold', 'bold', 'extrabold', 'black'],
      table: { defaultValue: { summary: 'normal' } }
    },
    className: { control: 'text' },
    styles: { control: 'object', description: 'Estilos en línea.' },
    props: { control: 'object', description: 'Atributos HTML para el `<p>`.' }
  }
}

export default meta
type Story = StoryObj<typeof Paragraph>

export const Basic: Story = {}

export const Sizes: Story = {
  render: (args) => (
    <>{(['sm', 'md', 'lg'] as const).map((size) => <Paragraph key={size} {...args} size={size}>Tamaño {size}: Hamburguesa clásica</Paragraph>)}</>
  )
}

export const Colors: Story = {
  render: (args) => (
    <>{(['default', 'primary', 'back'] as const).map((color) => <Paragraph key={color} {...args} color={color}>Color {color}: Total a pagar</Paragraph>)}</>
  )
}

export const Weights: Story = {
  render: (args) => (
    <>
      {(['hairline', 'thin', 'light', 'normal', 'medium', 'semibold', 'bold', 'extrabold', 'black'] as const).map((weight) => (
        <Paragraph key={weight} {...args} weight={weight}>Peso {weight}</Paragraph>
      ))}
    </>
  )
}

/** Texto secundario pequeño. */
export const Caption: Story = { args: { size: 'sm', children: 'Precios con IVA incluido.' } }

/** `className` adicional. */
export const CustomClass: Story = { args: { className: 'custom-class', children: 'Párrafo con clase propia' } }

/** `styles` aplica estilos en línea. */
export const CustomStyle: Story = { args: { styles: { color: '#0b7a3e', maxWidth: 280 }, children: 'Pago confirmado. Puedes imprimir el comprobante.' } }

/** `props` reenvía atributos al `<p>` (p. ej. para describir un campo). */
export const WithAttributes: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 4, maxWidth: 280 }}>
      <label htmlFor='nit'>NIT</label>
      <input id='nit' aria-describedby='nit-help' />
      <Paragraph {...args} size='sm' props={{ id: 'nit-help' }}>Sin dígito de verificación.</Paragraph>
    </div>
  )
}
