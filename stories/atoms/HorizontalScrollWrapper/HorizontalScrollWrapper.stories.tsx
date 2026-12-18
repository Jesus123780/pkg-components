import React, { useId } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { HorizontalScrollWrapper } from './index'

const DESCRIPTION = `
Minimapa (estilo Jira) para un elemento con scroll horizontal, como el tablero de pedidos por columnas. Muestra una miniatura por columna y una caja que representa la zona visible. **Flota fija en la esquina inferior derecha** de la ventana (respeta las áreas seguras); para colocarlo en otro sitio sobrescribe la posición con \`style\` o \`className\`.

## Interacción
- **Arrastrar** la caja desplaza el tablero; **clic** en cualquier punto del minimapa centra la caja allí.
- **Teclado** (con foco en la caja, \`role="scrollbar"\`): ← → mueven 80 % del ancho visible, RePág/AvPág un ancho completo, Inicio/Fin van a los extremos.
- Expone \`aria-controls\` (el \`targetId\`) y \`aria-valuenow\` en porcentaje.

## Props
- \`targetId\`: \`id\` del elemento con \`overflow-x: auto\` (obligatorio, debe existir al montar).
- \`columns\`: miniaturas dibujadas; con \`0\` no se renderiza.
- \`minimapWidth\` (120 px) y \`minViewportWidth\` (24 px, ancho mínimo de la caja).

## Rendimiento
El scroll y el arrastre no actualizan estado de React: la caja se mueve con \`transform\` una vez por frame y solo se vuelve a medir cuando el destino cambia de tamaño.
`

const STAGES = ['Nuevos', 'Aceptados', 'En preparación', 'Listos', 'En camino', 'Entregados', 'Concluidos', 'Cancelados']

const meta: Meta<typeof HorizontalScrollWrapper> = {
  title: 'atoms/HorizontalScrollWrapper',
  component: HorizontalScrollWrapper,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: DESCRIPTION } } },
  args: { columns: STAGES.length, minimapWidth: 120, minViewportWidth: 24 },
  argTypes: {
    targetId: { control: false, description: '`id` del elemento con scroll horizontal.' },
    columns: { control: { type: 'range', min: 0, max: 16, step: 1 }, description: 'Miniaturas; 0 oculta el minimapa.' },
    minimapWidth: { control: { type: 'range', min: 60, max: 300, step: 10 }, table: { defaultValue: { summary: '120' } } },
    minViewportWidth: { control: { type: 'range', min: 8, max: 80, step: 4 }, table: { defaultValue: { summary: '24' } } },
    className: { control: 'text' },
    style: { control: 'object' }
  }
}

export default meta
type Story = StoryObj<typeof HorizontalScrollWrapper>

const Board = ({ id, stages, width }: { id: string, stages: string[], width: number }): React.ReactElement => (
  <div id={id} style={{ display: 'flex', gap: 12, overflowX: 'auto', width, padding: 8, border: '1px solid #eee', borderRadius: 8 }}>
    {stages.map((stage, index) => (
      <section key={stage} aria-label={stage} style={{ flex: '0 0 220px', minHeight: 180, background: '#f6f6f6', borderRadius: 8, padding: 10, fontSize: 13 }}>
        <strong>{stage}</strong>
        {Array.from({ length: (index % 3) + 1 }, (_, card) => (
          <div key={card} style={{ marginTop: 8, padding: 10, background: '#fff', borderRadius: 6, border: '1px solid #e5e5e5' }}>Pedido #T-{1000 + index * 10 + card}</div>
        ))}
      </section>
    ))}
  </div>
)

/** Tablero de pedidos: el minimapa flota abajo a la derecha. */
export const OrdersBoard: Story = {
  render: function Render (args) {
    const id = `board-${useId().replace(/:/g, '')}`
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <strong>Pedidos de hoy</strong>
        <HorizontalScrollWrapper {...args} targetId={id} />
        <Board id={id} stages={STAGES} width={640} />
      </div>
    )
  }
}

/** Pocas columnas: la caja ocupa casi todo el minimapa. */
export const FewColumns: Story = {
  args: { columns: 4 },
  render: function Render (args) {
    const id = `board-${useId().replace(/:/g, '')}`
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <HorizontalScrollWrapper {...args} targetId={id} />
        <Board id={id} stages={STAGES.slice(0, 4)} width={640} />
      </div>
    )
  }
}

/** Minimapa ancho para tableros muy largos. */
export const WideMinimap: Story = {
  args: { minimapWidth: 220, columns: 14 },
  render: function Render (args) {
    const id = `board-${useId().replace(/:/g, '')}`
    const stages = [...STAGES, ...STAGES.slice(0, 6).map((stage) => `${stage} (sede 2)`)]
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <HorizontalScrollWrapper {...args} targetId={id} />
        <Board id={id} stages={stages} width={520} />
      </div>
    )
  }
}

/** Posición personalizada con `style`: dentro del flujo, sobre el tablero. */
export const InlinePosition: Story = {
  render: function Render (args) {
    const id = `board-${useId().replace(/:/g, '')}`
    return (
      <div style={{ display: 'grid', gap: 8, justifyItems: 'end', width: 640 }}>
        <HorizontalScrollWrapper {...args} targetId={id} style={{ position: 'static' }} />
        <Board id={id} stages={STAGES} width={640} />
      </div>
    )
  }
}

/** `columns={0}`: no se renderiza el minimapa. */
export const Hidden: Story = {
  args: { columns: 0 },
  render: function Render (args) {
    const id = `board-${useId().replace(/:/g, '')}`
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <HorizontalScrollWrapper {...args} targetId={id} />
        <Board id={id} stages={STAGES.slice(0, 3)} width={520} />
      </div>
    )
  }
}
