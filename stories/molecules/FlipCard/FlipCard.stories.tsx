import type { Meta, StoryObj } from '@storybook/react'
import { FlipCard } from './index'
import React from 'react'

const meta: Meta<typeof FlipCard> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Alterna entre dos caras de una misma tarjeta. Coloca el resumen en `frontChild` y el detalle en `backChild`.\n\n' +
          'Controla la cara visible con `flipped` y conecta `setFlipped` con el estado del padre. Reserva suficiente altura para la cara con más contenido.'
      }
    }
  },
  component: FlipCard,
  title: 'molecules/FlipCard',
  args: {
    backChild: <div>Back</div>,
    frontChild: <div>Front</div>,
    flipped: false,
    setFlipped: (flipped: boolean) => {
      console.log(flipped)
    }
  }
}

export default meta

type Story = StoryObj<typeof FlipCard>

export const FlipCardPrimary: Story = {
  args: {
  }
}

export const FlipCardPrimaryBack: Story = {
  args: {
    flipped: true
  }
}
