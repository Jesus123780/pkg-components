import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Column } from './index'

const DESCRIPTION = `
Contenedor flex vertical (\`flex-direction: column\`) para apilar elementos con separación uniforme. Pareja de [Row](?path=/docs/atoms-row--docs).

- \`gap\`: \`xs\` 4 px · \`sm\` 8 px · \`md\` 12 px · \`lg\` 16 px · \`xl\` 24 px.
- \`alignItems\` (eje horizontal): \`flex-start\`, \`center\`, \`flex-end\`. Sin valor, los hijos se estiran a todo el ancho.
- \`justifyContent\` (eje vertical, necesita altura): \`flex-start\`, \`center\`, \`flex-end\`, \`space-between\`.
- \`as\`: etiqueta semántica (\`section\`, \`ul\`, \`form\`…). Cualquier otra prop (\`aria-*\`, \`data-*\`, \`id\`) se reenvía al elemento.
- \`width\` se reenvía como atributo HTML y no fija el ancho: usa \`style={{ width }}\`.
- Si necesitas \`onClick\`, prefiere \`as='button'\` o un botón dentro: un \`div\` clicable no es accesible por teclado.
`

const box = (label: string, height = 32): React.ReactElement => (
  <div key={label} style={{ padding: '6px 12px', minHeight: height, borderRadius: 6, background: '#fde2e4', color: '#7a1a22', fontSize: 13, boxSizing: 'border-box' }}>{label}</div>
)

const meta: Meta<typeof Column> = {
  title: 'atoms/Column',
  component: Column,
  tags: ['autodocs'],
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  args: { gap: 'sm', children: [box('Nombre'), box('Precio'), box('Categoría')] },
  argTypes: {
    gap: { control: 'inline-radio', options: [undefined, 'xs', 'sm', 'md', 'lg', 'xl'] },
    alignItems: { control: 'inline-radio', options: [undefined, 'flex-start', 'center', 'flex-end'] },
    justifyContent: { control: 'inline-radio', options: [undefined, 'flex-start', 'center', 'flex-end', 'space-between'] },
    as: { control: 'text', description: 'Etiqueta HTML o componente a renderizar.', table: { defaultValue: { summary: 'div' } } },
    children: { control: false },
    style: { control: 'object' },
    className: { control: 'text' },
    onClick: { action: 'onClick' }
  },
  decorators: [(StoryFn) => <div style={{ width: 260, outline: '1px dashed #ccc' }}><StoryFn /></div>]
}
export default meta
type Story = StoryObj<typeof Column>

export const Default: Story = {}

export const Gaps: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((gap) => (
        <div key={gap} style={{ display: 'grid', gap: 6, fontSize: 12, width: 80 }}>
          {gap}
          <Column gap={gap}>{[box('A'), box('B'), box('C')]}</Column>
        </div>
      ))}
    </div>
  ),
  decorators: []
}

export const AlignCenter: Story = { args: { alignItems: 'center' } }
export const AlignEnd: Story = { args: { alignItems: 'flex-end' } }

/** `space-between` con altura fija: cabecera arriba y acciones abajo. */
export const SpaceBetween: Story = {
  args: { justifyContent: 'space-between', style: { height: 220 }, children: [box('Cabecera'), box('Acciones')] }
}

/** `justifyContent='center'` con altura: estado vacío centrado. */
export const CenteredEmptyState: Story = {
  args: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'xs',
    style: { height: 200 },
    children: [<strong key='t'>Sin pedidos</strong>, <span key='s' style={{ fontSize: 13, color: '#666' }}>Los nuevos pedidos aparecerán aquí</span>]
  }
}

/** `as='ul'`: lista semántica. */
export const AsList: Story = {
  args: {
    as: 'ul',
    gap: 'xs',
    style: { listStyle: 'none', padding: 0, margin: 0 },
    children: ['Efectivo', 'Tarjeta', 'Transferencia'].map((item) => <li key={item}>{box(item)}</li>)
  }
}

/** Formulario vertical con `as='form'`. */
export const AsForm: Story = {
  args: {
    as: 'form',
    gap: 'md',
    'aria-label': 'Nuevo cliente',
    children: [
      <input key='n' aria-label='Nombre' placeholder='Nombre' style={{ padding: 8 }} />,
      <input key='p' aria-label='Teléfono' placeholder='Teléfono' style={{ padding: 8 }} />,
      <button key='b' type='button' style={{ padding: 8 }}>Guardar</button>
    ]
  }
}
