import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Row } from './index'

const DESCRIPTION = `
Contenedor flex horizontal para alinear elementos en línea. Pareja de [Column](?path=/docs/atoms-column--docs).

- \`gap\`: \`xs\` 4 px · \`sm\` 8 px · \`md\` 12 px · \`lg\` 16 px · \`xl\` 24 px.
- \`justifyContent\`: \`flex-start\`, \`center\`, \`flex-end\`, \`space-between\` (título a la izquierda y acciones a la derecha).
- \`alignItems\`: \`center\` (ícono + texto) o \`flex-start\` (bloques de distinta altura alineados arriba).
- \`as\`: etiqueta semántica (\`header\`, \`nav\`, \`footer\`…).
- A diferencia de \`Column\`, **no reenvía** otras props (\`aria-*\`, \`data-*\`, \`id\`): si las necesitas, envuelve o usa \`Column\` con \`style={{ flexDirection: 'row' }}\`.
- No hace salto de línea; para contenido que debe envolverse añade \`style={{ flexWrap: 'wrap' }}\`.
`

const chip = (label: string): React.ReactElement => (
  <span key={label} style={{ padding: '6px 12px', borderRadius: 999, background: '#fde2e4', color: '#7a1a22', fontSize: 13, whiteSpace: 'nowrap' }}>{label}</span>
)

const meta: Meta<typeof Row> = {
  component: Row,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { gap: 'sm', children: [chip('Efectivo'), chip('Tarjeta'), chip('Transferencia')] },
  argTypes: {
    gap: { control: 'inline-radio', options: [undefined, 'xs', 'sm', 'md', 'lg', 'xl'] },
    alignItems: { control: 'inline-radio', options: [undefined, 'center', 'flex-start'] },
    justifyContent: { control: 'inline-radio', options: [undefined, 'flex-start', 'center', 'space-between', 'flex-end'] },
    as: { control: 'text', table: { defaultValue: { summary: 'div' } } },
    children: { control: false },
    style: { control: 'object' },
    className: { control: 'text' },
    onClick: { action: 'onClick' }
  },
  decorators: [(StoryFn) => <div style={{ width: 420, outline: '1px dashed #ccc' }}><StoryFn /></div>]
}

export default meta
type Story = StoryObj<typeof Row>

export const Primary: Story = { args: { justifyContent: 'flex-start' } }

export const Gaps: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((gap) => (
        <Row key={gap} gap={gap} alignItems='center'><span style={{ width: 24, fontSize: 12 }}>{gap}</span>{chip('A')}{chip('B')}{chip('C')}</Row>
      ))}
    </div>
  )
}

export const Centered: Story = { args: { justifyContent: 'center' } }
export const End: Story = { args: { justifyContent: 'flex-end' } }

/** Cabecera de sección: título a la izquierda y acción a la derecha. */
export const SpaceBetweenHeader: Story = {
  args: {
    as: 'header',
    justifyContent: 'space-between',
    alignItems: 'center',
    children: [<strong key='t'>Pedidos recientes</strong>, <button key='b' type='button'>Ver todos</button>]
  }
}

/** Ícono y texto alineados al centro. */
export const IconAndText: Story = {
  args: {
    alignItems: 'center',
    gap: 'xs',
    children: [<span key='i' aria-hidden='true'>●</span>, <span key='t'>Caja abierta</span>]
  }
}

/** `alignItems='flex-start'`: bloques de distinta altura alineados arriba. */
export const AlignTop: Story = {
  args: {
    alignItems: 'flex-start',
    gap: 'md',
    children: [
      <div key='a' style={{ height: 80, width: 80, background: '#eee', borderRadius: 8 }} />,
      <div key='b' style={{ fontSize: 13 }}><strong>Hamburguesa</strong><br />Carne, queso y papas</div>
    ]
  }
}

/** Contenido que se envuelve con `flexWrap`. */
export const Wrapping: Story = {
  args: {
    gap: 'xs',
    style: { flexWrap: 'wrap' },
    children: ['Bebidas', 'Entradas', 'Platos fuertes', 'Postres', 'Combos', 'Infantil', 'Vegetariano'].map(chip)
  }
}
