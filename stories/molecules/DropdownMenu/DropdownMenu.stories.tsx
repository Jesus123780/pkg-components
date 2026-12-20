import type { StoryObj } from '@storybook/react'
import { useArgs } from '@storybook/preview-api'
import { fn } from '@storybook/test'
import { DropdownMenu } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Despliega acciones contextuales. Cada elemento de `options` puede tener una etiqueta, un icono y una acción.\n\n' +
          'Coordina `show` con `onClose` y asigna `ariaLabel` al menú. Usa `disabled` para conservar una opción temporalmente indisponible y `separatorBefore` para separar grupos.'
      }
    }
  },
  title: 'molecules/DropdownMenu',
  component: DropdownMenu
}

export const Default: StoryObj<typeof DropdownMenu> = {
  args: {
    options: [
      { optionName: 'Editar producto', icon: 'IconEdit', action: fn() },
      { optionName: 'Eliminar producto', icon: 'IconDelete', destructive: true, separatorBefore: true, action: fn() }
    ],
    ariaLabel: 'Acciones del producto',
    show: true,
    position: { x: 40, y: 64 }
  },
  render: function Example (args) {
    const [, update] = useArgs()
    return (
      <>
        <button type='button' onClick={() => update({ show: true })}>Acciones del producto</button>
        <DropdownMenu {...args} onClose={() => update({ show: false })} />
      </>
    )
  }
}
