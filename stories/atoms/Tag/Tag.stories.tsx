import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Tag } from './index'

const DESCRIPTION = `
Etiqueta compacta de texto (obligatorio, nuevo, descuento, categoría). Para **estados** usa \`StatusTag\`, que añade tono semántico e ícono.

## Apariencia
- \`variant\`: \`solid\` (por defecto), \`soft\`, \`outline\`, \`subtle\`.
- \`backgroundColor\` (por defecto \`gray\`): \`primary\`, \`secondary\`, \`green\`, \`success\`, \`error\`, \`warning\` (con variantes \`-light\`), \`black\`, \`white\`, \`gray\`, \`gray-light\`, \`transparent\`.
- \`color\` (texto) y \`borderColor\`: \`primary\`, \`secondary\`, \`success\`, \`error\`, \`warning\`, \`black\`, \`white\`, \`gray\`. \`bordered\` dibuja el borde.
- \`size\`: \`xs\`–\`xl\` (\`md\`). \`rounded\`: \`none\`, \`xs\` (por defecto), \`sm\`, \`md\`, \`lg\`, \`full\` (píldora). \`weight\`: \`normal\`, \`medium\` (por defecto), \`semibold\`, \`bold\`.
- \`uppercase\` o \`textTransform\`; \`align\`, \`lineHeight\`, \`fullWidth\`.

## Contenido y semántica
- \`label\` y/o \`children\` (se muestran ambos, en ese orden).
- \`as\`: elemento HTML (\`span\` por defecto; \`li\` en listas).
- \`disabled\` atenúa la etiqueta y expone \`aria-disabled\`.
- Comprueba el contraste de la combinación de \`color\` y \`backgroundColor\`.
`

const meta: Meta<typeof Tag> = {
  component: Tag,
  title: 'atoms/Tag',
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { label: 'OBLIGATORIO' },
  argTypes: {
    label: { control: 'text' },
    children: { control: 'text' },
    variant: { control: 'inline-radio', options: ['solid', 'soft', 'outline', 'subtle'], table: { defaultValue: { summary: 'solid' } } },
    backgroundColor: {
      control: 'select',
      options: ['primary', 'primary-light', 'secondary', 'secondary-light', 'green', 'success', 'success-light', 'error', 'error-light', 'warning', 'warning-light', 'black', 'white', 'gray', 'gray-light', 'transparent'],
      table: { defaultValue: { summary: 'gray' } }
    },
    color: { control: 'select', options: ['primary', 'secondary', 'success', 'error', 'warning', 'black', 'white', 'gray'] },
    borderColor: { control: 'select', options: ['primary', 'secondary', 'success', 'error', 'warning', 'black', 'white', 'gray'] },
    bordered: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'], table: { defaultValue: { summary: 'md' } } },
    rounded: { control: 'inline-radio', options: ['none', 'xs', 'sm', 'md', 'lg', 'full'], table: { defaultValue: { summary: 'xs' } } },
    weight: { control: 'inline-radio', options: ['normal', 'medium', 'semibold', 'bold'], table: { defaultValue: { summary: 'medium' } } },
    uppercase: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    textTransform: { control: 'inline-radio', options: ['none', 'uppercase', 'lowercase', 'capitalize'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    fullWidth: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    disabled: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    as: { control: 'text', table: { defaultValue: { summary: 'span' } } },
    className: { control: 'text' },
    style: { control: 'object' }
  }
}

export default meta
type Story = StoryObj<typeof Tag>

const row: React.CSSProperties = { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }

export const Primary: Story = {}

export const Variants: Story = {
  render: (args) => (
    <div style={row}>
      {(['solid', 'soft', 'outline', 'subtle'] as const).map((variant) => (
        <Tag key={variant} {...args} variant={variant} backgroundColor='primary' color='primary' borderColor='primary' label={variant} />
      ))}
    </div>
  )
}

export const BackgroundColors: Story = {
  render: (args) => (
    <div style={{ ...row, maxWidth: 560 }}>
      {(['primary', 'primary-light', 'secondary', 'secondary-light', 'green', 'success', 'success-light', 'error', 'error-light', 'warning', 'warning-light', 'black', 'white', 'gray', 'gray-light', 'transparent'] as const).map((backgroundColor) => (
        <Tag key={backgroundColor} {...args} backgroundColor={backgroundColor} color={['primary', 'secondary', 'green', 'success', 'error', 'black'].includes(backgroundColor) ? 'white' : 'black'} label={backgroundColor} bordered={backgroundColor === 'white' || backgroundColor === 'transparent'} borderColor='gray' />
      ))}
    </div>
  )
}

export const Sizes: Story = {
  render: (args) => <div style={row}>{(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => <Tag key={size} {...args} size={size} label={size} />)}</div>
}

export const Rounded: Story = {
  render: (args) => <div style={row}>{(['none', 'xs', 'sm', 'md', 'lg', 'full'] as const).map((rounded) => <Tag key={rounded} {...args} rounded={rounded} label={rounded} />)}</div>
}

export const Weights: Story = {
  render: (args) => <div style={row}>{(['normal', 'medium', 'semibold', 'bold'] as const).map((weight) => <Tag key={weight} {...args} weight={weight} label={weight} />)}</div>
}

/** Borde con color propio. */
export const Bordered: Story = { args: { label: 'Nuevo', bordered: true, borderColor: 'success', color: 'success', backgroundColor: 'transparent' } }

/** Píldora de descuento. */
export const DiscountPill: Story = { args: { label: '-20 %', backgroundColor: 'primary', color: 'white', rounded: 'full', weight: 'bold', size: 'sm' } }

/** `label` + `children`. */
export const WithChildren: Story = { args: { label: 'Stock: ', children: <strong>12</strong>, backgroundColor: 'gray-light' } }

export const Uppercase: Story = { args: { label: 'requerido', uppercase: true } }

export const Disabled: Story = { args: { label: 'Agotado', disabled: true } }

/** Ancho completo del contenedor. */
export const FullWidth: Story = {
  args: { label: 'Envío gratis', fullWidth: true, align: 'center', backgroundColor: 'success-light', color: 'success' },
  decorators: [(StoryFn) => <div style={{ width: 240 }}><StoryFn /></div>]
}

/** Lista de categorías con `as='li'`. */
export const AsList: Story = {
  render: (args) => (
    <ul aria-label='Categorías' style={{ ...row, listStyle: 'none', padding: 0, margin: 0 }}>
      {['Hamburguesas', 'Bebidas', 'Postres'].map((label) => <Tag key={label} {...args} as='li' label={label} rounded='full' backgroundColor='gray-light' />)}
    </ul>
  )
}
