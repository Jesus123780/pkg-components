import React from 'react'
import { QuantityButton } from './index'
import { type QuantityButtonProps } from './types'

// More on default export: https://storybook.js.org/docs/react/writing-stories/introduction#default-export
export default {
  title: 'molecules/QuantityButton',
  component: QuantityButton,
  // More on argTypes: https://storybook.js.org/docs/react/api/argtypes
  argTypes: {
    backgroundColor: { control: 'color' }
  }
}

// More on component templates: https://storybook.js.org/docs/react/writing-stories/introduction#using-args
const Template = (args: QuantityButtonProps) => {
  return <QuantityButton {...args} />
}

export const TemplateQuantityButton = Template.bind({})
// More on args: https://storybook.js.org/docs/react/writing-stories/args
TemplateQuantityButton.args = {
  quantity: 1
}
const EditableTemplate = (args: QuantityButtonProps): JSX.Element => {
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
