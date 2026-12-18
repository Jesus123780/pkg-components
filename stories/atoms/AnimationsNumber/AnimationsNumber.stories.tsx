import React, { useState } from 'react'
import { type Meta, type StoryObj } from '@storybook/react'
import { AnimationsNumber, type AnimationsNumberProps } from './index'

const meta: Meta<AnimationsNumberProps> = {
  title: 'atoms/AnimationsNumber',
  component: AnimationsNumber,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Número tipo odómetro: cada dígito rueda hasta su valor al montar y al cambiar. Hereda fuente, tamaño y color; respeta `prefers-reduced-motion`.'
      }
    }
  },
  argTypes: {
    duration: { control: { type: 'range', min: 200, max: 2000, step: 50 } },
    stagger: { control: { type: 'range', min: 0, max: 200, step: 10 } }
  },
  decorators: [
    (Story) => (
      <div style={{ fontSize: 56, fontWeight: 700 }}>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<AnimationsNumberProps>

export const Primary: Story = {
  args: {
    text: '3000'
  }
}

/** Cambia el valor para ver el giro desde el número anterior. */
export const ChangingValue: Story = {
  args: { text: '$ 12.450,00' },
  render: function Render (args) {
    const [value, setValue] = useState(12450)
    const format = (amount: number): string => `$ ${amount.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`
    return (
      <div style={{ display: 'grid', gap: 16, justifyItems: 'center' }}>
        <AnimationsNumber {...args} text={format(value)} />
        <button
          type='button'
          style={{ fontSize: 14, padding: '8px 14px', cursor: 'pointer' }}
          onClick={() => { setValue(Math.round(Math.random() * 99999) + Math.round(Math.random() * 99) / 100) }}
        >
          Nuevo valor
        </button>
      </div>
    )
  }
}
