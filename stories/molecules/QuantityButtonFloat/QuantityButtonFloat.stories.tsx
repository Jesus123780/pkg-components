import { useArgs } from '@storybook/preview-api'
import { useRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { QuantityButtonFloat } from './index'

const meta: Meta<typeof QuantityButtonFloat> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Selector compacto que se superpone a una tarjeta. `open` expande el control y `editable` junto con `editing` muestra la entrada numérica.\n\n' +
          'Introduce una cantidad y usa Enter para confirmar o Escape para cancelar. El padre debe aplicar o descartar la edición. Proporciona `label` para identificar el producto.\n\n' +
          'El contenedor puede ajustar el ancho con `--quantity-float-width` (100px, control abierto) y `--quantity-float-action-width` (30px, cancelar y confirmar).'
      }
    }
  },
  component: QuantityButtonFloat,
  title: 'molecules/QuantityButtonFloat',
  args: { quantity: 2, label: 'Cantidad de café', open: true, editable: true },
  argTypes: {
    quantity: { control: { type: 'number', min: 1 }, description: 'Valor de la línea de pedido.' },
    open: { control: 'boolean', description: 'Expande el control para mostrar ambos botones.' },
    editing: { control: 'boolean', description: 'Activa el campo de cantidad si editable está habilitado.' }
  },
  render: function Quantity (args) {
    const [, update] = useArgs()
    const quantity = args.quantity ?? 1
    const original = useRef(quantity)
    return (
      <div style={{ padding: 16 }}>
        <QuantityButtonFloat
          {...args}
          handleIncrement={() => update({ quantity: quantity + 1, open: true })}
          handleDecrement={() => update({ quantity: Math.max(1, quantity - 1) })}
          handleToggleEditingStatus={() => {
            original.current = quantity
            update({ editing: true })
          }}
          handleChangeQuantity={({ target }) => update({ quantity: target.value })}
          handleSuccessUpdateQuantity={() => update({ editing: false })}
          handleCancelUpdateQuantity={() => update({ quantity: original.current, editing: false })}
        />
      </div>
    )
  }
}

export default meta
type Story = StoryObj<typeof QuantityButtonFloat>

export const QuantityButtonFloatPrimary: Story = { name: 'Aumentar o reducir' }
export const QuantityButtonFloatPrimaryEditable: Story = {
  name: 'Escribir una cantidad',
  args: { editing: true }
}
