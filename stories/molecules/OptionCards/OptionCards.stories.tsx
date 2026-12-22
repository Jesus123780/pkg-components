import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'

import { OptionCards } from './index'

const meta = {
  title: 'Molecules/OptionCards',
  component: OptionCards,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: {
    label: '¿Cómo consigues este producto?',
    hint: 'Puedes cambiarlo después.',
    value: null,
    onChange: () => {},
    options: [
      { value: 'PREPARED', title: 'Preparado', description: 'Almuerzos, postres, jugos.', icon: 'IconCookingPot' },
      { value: 'PURCHASED', title: 'Comprado a un proveedor', description: 'Gaseosas, paquetes, abarrotes.', icon: 'IconBarcodeScan' }
    ]
  }
} satisfies Meta<typeof OptionCards>

export default meta
type Story = StoryObj<typeof meta>

const Controlled = (args: React.ComponentProps<typeof OptionCards>): React.ReactElement => {
  const [value, setValue] = useState(args.value)
  return <OptionCards {...args} onChange={setValue} value={value} />
}

export const Default: Story = { render: args => <Controlled {...args} /> }
export const Selected: Story = { args: { value: 'PREPARED' }, render: args => <Controlled {...args} /> }
export const Disabled: Story = { args: { value: 'PURCHASED', disabled: true } }
export const Launch: Story = { args: { variant: 'launch' } }
