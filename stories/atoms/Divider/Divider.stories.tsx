import React from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { Divider } from './index'

const DESCRIPTION = `
Línea separadora horizontal de 1 px (\`--color-neutral-gray\`) a todo el ancho.

- \`borderTop\` / \`borderBottom\`: dónde se dibuja la línea. Sin ninguno, el divisor es solo un espaciador invisible.
- \`marginTop\` / \`marginBottom\`: cadenas CSS (\`'12px'\`, \`'1rem'\`). Por defecto 0.
- \`margin\` (número en px) solo afecta a los márgenes laterales: los verticales los fija \`marginTop\`/\`marginBottom\`.
- \`style\` se aplica al final y sobrescribe todo lo anterior.
- Es decorativo (\`div\` sin rol). Si separa secciones con significado, usa encabezados o \`<hr>\`.
`

const meta: Meta<typeof Divider> = {
  title: 'Atoms/Divider',
  component: Divider,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DESCRIPTION } } },
  args: { borderTop: true },
  argTypes: {
    borderTop: { control: 'boolean', description: 'Línea en el borde superior.' },
    borderBottom: { control: 'boolean', description: 'Línea en el borde inferior.' },
    margin: { control: { type: 'number' }, description: 'Margen en px; solo laterales en la práctica.' },
    marginTop: { control: { type: 'text' }, description: 'Margen superior CSS.' },
    marginBottom: { control: { type: 'text' }, description: 'Margen inferior CSS.' },
    style: { control: 'object', description: 'Estilos en línea finales.' }
  },
  decorators: [(StoryFn) => (
    <div style={{ width: 320, fontSize: 14 }}>
      <p style={{ margin: 0 }}>Subtotal</p>
      <StoryFn />
      <p style={{ margin: 0 }}>Total</p>
    </div>
  )]
}

export default meta

type Story = StoryObj<typeof Divider>

export const Default: Story = {}

/** Espacio arriba y abajo de la línea. */
export const WithSpacing: Story = { args: { marginTop: '12px', marginBottom: '12px' } }

export const TopAndBottomBorder: Story = { args: { borderTop: true, borderBottom: true, marginTop: '8px', marginBottom: '8px', style: { height: 8 } } }

/** Sin bordes: espaciador invisible. */
export const Spacer: Story = { args: { borderTop: false, style: { height: 24 } } }

/** `margin` en px: sangría lateral. */
export const Inset: Story = { args: { margin: 24, marginTop: '8px', marginBottom: '8px' } }

export const WithCustomStyle: Story = { args: { marginTop: '12px', marginBottom: '12px', style: { borderTop: '2px dashed var(--color-primary-red)' } } }
