import type { Meta, StoryObj } from '@storybook/react'

import { SegmentedProgress } from './index'

const meta = {
  title: 'Molecules/SegmentedProgress',
  component: SegmentedProgress,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Barra apilada que reparte un total entre estados (p. ej. unidades facturadas, devueltas y por facturar).

- Tonos semánticos de \`StatusTag\`; la leyenda repite cada valor en texto (el color no es la única señal).
- \`role='img'\` con un resumen accesible de todos los segmentos.
- \`total\` mayor que la suma deja el resto vacío (avance parcial).
        `
      }
    }
  },
  tags: ['autodocs'],
  args: {
    label: 'Estado de las 10 unidades recibidas',
    segments: [
      { id: 'invoiced', label: 'Facturadas', value: 6, tone: 'success', display: '6 u.' },
      { id: 'returned', label: 'Devueltas', value: 1, tone: 'refunded', display: '1 u.' },
      { id: 'pending', label: 'Por facturar', value: 3, tone: 'review', display: '3 u.', hint: '$ 13.500' }
    ]
  }
} satisfies Meta<typeof SegmentedProgress>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Partial: Story = {
  args: {
    label: 'Recibido de la orden',
    total: 20,
    segments: [{ id: 'received', label: 'Recibidas', value: 8, tone: 'success', display: '8 de 20' }]
  }
}

export const WithoutLegend: Story = { args: { hideLegend: true } }
