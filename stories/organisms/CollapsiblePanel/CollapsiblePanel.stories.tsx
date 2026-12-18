import React from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { CollapsiblePanel } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Permite plegar una sección desde la parte superior o inferior. Asigna un `label` que identifique el contenido incluso con el panel cerrado.\n\n' +
          'Para controlar el estado, usa `expanded` y `onExpandedChange`. Para iniciar el panel con un estado propio, usa `defaultExpanded`. Asigna una `storageKey` distinta a cada preferencia que quieras recordar.'
      }
    }
  },
  title: 'organisms/CollapsiblePanel',
  component: CollapsiblePanel,
  args: {
    label: 'detalles del pedido',
    children: (
      <div style={{ padding: '8px 12px 16px' }}>
        <p>Método de pago: efectivo</p>
        <p>Caja abierta</p>
        <button type='button'>Poner en espera</button>
      </div>
    )
  }
} satisfies Meta<typeof CollapsiblePanel>

export default meta
type Story = StoryObj<typeof meta>

export const BottomPanel: Story = {
  name: 'Panel inferior',
  render: args => (
    <div style={{ display: 'grid', gridTemplateRows: '1fr auto', minHeight: 330, maxWidth: 480 }}>
      <div style={{ overflow: 'auto', padding: 12 }}>
        <p>Hamburguesa × 2</p>
        <p>Papas × 1</p>
      </div>
      <div style={{ padding: 12, border: '1px solid var(--color-neutral-gray, #ddd)', borderRadius: 8 }}>
        <strong>Total del pedido: $ 25.000</strong>
        <CollapsiblePanel {...args} />
        <button type='button'>Cobrar</button>
      </div>
    </div>
  )
}

export const TopPanel: Story = {
  name: 'Panel superior',
  args: { expandDirection: 'down', defaultExpanded: false }
}
