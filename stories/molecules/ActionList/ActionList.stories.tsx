import React from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { ActionList, ActionListItem } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Reúne acciones relacionadas bajo un mismo encabezado. Define la etiqueta y el manejador de cada opción.\n\n' +
          'Reserva el tono destructivo para las acciones que eliminan datos. La confirmación y la actualización de la lista corresponden al padre.'
      }
    }
  },
  title: 'molecules/ActionList',
  component: ActionList,
  args: { label: 'Acciones de WhatsApp', title: 'Acciones', children: null }
} satisfies Meta<typeof ActionList>

export default meta
type Story = StoryObj<typeof meta>

export const ConAccionDestructiva: Story = {
  name: 'Con acción destructiva',
  render: args => (
    <div style={{ maxWidth: 360 }}>
      <ActionList {...args}>
        <ActionListItem icon='IconPlusUser' label='Importar contactos como clientes' description='Tú eliges cuáles; los que ya son clientes no se modifican.' onClick={() => undefined} />
        <ActionListItem icon='IconLogout' tone='danger' label='Desvincular WhatsApp' description='Cierra la sesión y borra las credenciales de este equipo.' onClick={() => undefined} />
      </ActionList>
    </div>
  )
}
