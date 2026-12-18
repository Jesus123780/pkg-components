import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Button } from '../Button'
import { Icon } from '../Icon'
import { Tooltip } from './index'

const DESCRIPTION = `
Etiqueta breve que explica un control al pasar el puntero o al enfocarlo con teclado.

- El disparador (\`children\`) recibe \`aria-describedby\` apuntando al tooltip (\`role="tooltip"\`). Texto suelto se envuelve en un span enfocable.
- \`position\`: \`top\` (por defecto), \`bottom\`, \`left\`, \`right\`.
- \`hover={false}\` lo deja siempre visible (onboarding, ayudas fijas).
- \`portal\`: lo renderiza en \`document.body\` con posición fija; úsalo dentro de tablas, áreas con scroll o cabeceras con \`overflow: hidden\` que lo recortarían. Se cierra al hacer scroll.
- Botones solo con ícono: combina \`Tooltip\` con un \`title\`/\`aria-label\` en el botón; el tooltip describe, no nombra.
- Textos cortos (una línea). Información larga o interactiva va en un popover o modal.
`

const meta: Meta<typeof Tooltip> = {
  component: Tooltip,
  title: 'atoms/Tooltip',
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } }
  },
  argTypes: {
    text: { control: 'text', description: 'Contenido del tooltip.' },
    position: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'], table: { defaultValue: { summary: 'top' } } },
    showArrow: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    hover: { control: 'boolean', description: 'Mostrar al pasar el puntero o enfocar. `false` lo deja visible.', table: { defaultValue: { summary: 'true' } } },
    portal: { control: 'boolean', description: 'Renderiza en `document.body` para evitar recortes.', table: { defaultValue: { summary: 'false' } } },
    borderRadius: { control: 'text' },
    children: { control: false },
    bottom: { control: false },
    left: { control: false },
    arrowOffset: { control: false },
    rotate: { control: false }
  },
  args: {
    text: 'Guarda los cambios del producto',
    position: 'top',
    children: <Button type='button' primary>Guardar</Button>
  },
  decorators: [
    (StoryFn) => (
      <div style={{ padding: 64 }}>
        <StoryFn />
      </div>
    )
  ]
}

export default meta

type Story = StoryObj<typeof Tooltip>

/** Pasa el puntero o enfoca el botón con Tab. */
export const Primary: Story = {}

export const TopPosition: Story = { args: { position: 'top', text: 'Arriba' } }
export const BottomPosition: Story = { args: { position: 'bottom', text: 'Abajo' } }
export const LeftPosition: Story = { args: { position: 'left', text: 'Izquierda' } }
export const RightPosition: Story = { args: { position: 'right', text: 'Derecha' } }

/** `hover={false}`: siempre visible. */
export const AlwaysVisible: Story = {
  args: { hover: false, text: 'Nuevo: importa productos desde Excel' }
}

export const WithoutArrow: Story = {
  args: { showArrow: false, hover: false, text: 'Sin flecha' }
}

/** Botón solo con ícono: el botón se nombra con `title`; el tooltip lo describe. */
export const IconButton: Story = {
  args: {
    text: 'Elimina el producto del catálogo',
    children: <Button type='button' border='none' iconName='IconDelete' title='Eliminar producto' padding='8px' />
  }
}

/** Texto como disparador: se envuelve en un span enfocable. */
export const TextTrigger: Story = {
  args: {
    text: 'Impuestos incluidos en el precio',
    children: 'IVA incluido'
  }
}

/** `portal`: dentro de un contenedor con `overflow: hidden` el tooltip no se recorta. */
export const InsideClippingContainer: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24 }}>
      {[false, true].map((portal) => (
        <div key={String(portal)} style={{ width: 180, height: 56, overflow: 'hidden', border: '1px dashed #bbb', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Tooltip {...args} portal={portal} hover={!portal} text={portal ? 'Con portal: visible' : 'Sin portal: recortado'}>
            <button type='button' style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 0, background: 'none', cursor: 'pointer' }}>
              <Icon icon='IconInfo' size={16} color='currentColor' />
              {portal ? 'portal' : 'sin portal'}
            </button>
          </Tooltip>
        </div>
      ))}
    </div>
  )
}
