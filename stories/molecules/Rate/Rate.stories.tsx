import React from 'react'
import { Rate } from './index'

import type { Meta, StoryObj } from '@storybook/react'
import { useArgs } from '@storybook/preview-api'
import { fn } from '@storybook/test'

const meta: Meta<typeof Rate> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Muestra una calificación de una a cinco estrellas por defecto. `rating` controla el valor confirmado y `onRating` entrega el número elegido.\n\n' +
          'Pasa el cursor para previsualizar una puntuación y pulsa para confirmarla. `noHover` desactiva la previsualización. Personaliza `color` con `filled` y `unfilled`.'
      }
    }
  },
  title: 'molecules/Rate',
  component: Rate,
  args: { count: 5, rating: 3, size: 24, noHover: false, onRating: fn() },
  argTypes: {
    count: { control: { type: 'number', min: 1, max: 10 }, description: 'Número de estrellas.' },
    rating: { control: { type: 'number', min: 0 }, description: 'Puntuación confirmada.' },
    size: { control: { type: 'number', min: 12, max: 64 }, description: 'Tamaño de cada estrella en píxeles.' },
    color: { control: 'object', description: 'Colores de las estrellas seleccionadas y vacías.' },
    noHover: { control: 'boolean', description: 'Conserva la puntuación visible al mover el puntero.' }
  },
  render: function Rating (args) {
    const [, update] = useArgs<React.ComponentProps<typeof Rate>>()
    return <Rate {...args} onRating={rating => {
      update({ rating })
      args.onRating?.(rating)
    }} />
  }
}
export default meta
type Story = StoryObj<typeof Rate>

export const Default: Story = { name: 'Seleccionar puntuación' }
export const LargeSize: Story = { name: 'Estrellas grandes', args: { rating: 2, size: 40 } }
export const NoHoverEffect: Story = { name: 'Sin vista previa', args: { noHover: true, rating: 2 } }
export const OnRatingCallback: Story = {
  name: 'Registrar selección en Actions',
  args: { rating: 4, color: { filled: '#176755', unfilled: '#e3ebe9' } }
}
