import React from 'react'
import type { StoryFn } from '@storybook/react'
import { QuantityButton } from './index'
import { type QuantityButtonProps } from './types'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Selector de unidades con acciones de aumento y disminución. El padre proporciona `quantity` y actualiza el valor al recibir los eventos.\n\n' +
          'Prueba el límite inferior y el estado deshabilitado. Con `showNegativeButton` o `showPositiveButton` en true se deshabilita el botón correspondiente.'
      }
    }
  },
  title: 'molecules/QuantityButton',
  component: QuantityButton
}

const Template: StoryFn<QuantityButtonProps> = (args) => {
  return <QuantityButton {...args} />
}

export const TemplateQuantityButton = Template.bind({})
TemplateQuantityButton.args = {
  quantity: 1
}
const EditableTemplate: StoryFn<QuantityButtonProps> = (args) => {
  const [quantity, setQuantity] = React.useState(args.quantity)
  return (
    <QuantityButton
      {...args}
      editable
      quantity={quantity}
      handleDecrement={() => { setQuantity(value => Math.max(args.min ?? 0, value - 1)) }}
      handleIncrement={() => { setQuantity(value => value + 1) }}
      onChangeQuantity={setQuantity}
    />
  )
}

export const Editable = EditableTemplate.bind({})
Editable.args = {
  quantity: 12,
  min: 0,
  inputAriaLabel: 'Stock disponible'
}
