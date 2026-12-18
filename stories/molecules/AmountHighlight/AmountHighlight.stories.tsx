import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { StatusTag } from '../../atoms/StatusTag'
import { AmountHighlight } from './index'

const meta = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Destaca un importe junto a su concepto. Envía el valor en `amount`, la moneda en `currency` y el contexto adicional en `caption`.\n\n' +
          'Compara el ejemplo sin importe con un valor de cero. Usa **Large Amount** para comprobar cómo encajan las cifras largas.'
      }
    }
  },
  title: 'Molecules/AmountHighlight',
  component: AmountHighlight,
  args: { label: 'Total a devolver', amount: '106000.50', currency: 'COP', caption: '2 productos · 3 unidades seleccionadas' },
  decorators: [Story => <div style={{ maxWidth: 360, padding: 16, background: '#fff' }}><Story /></div>]
} satisfies Meta<typeof AmountHighlight>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Medium: Story = { args: { size: 'md', label: 'Ya devuelto', amount: '53000', caption: '1 devolución completada' } }
export const Positive: Story = { args: { tone: 'positive', status: <StatusTag tone='success' label='Lista para aprobar' size='sm' /> } }
export const Caution: Story = {
  args: { tone: 'caution', amount: '980000', caption: 'Supera el límite de caja: requiere aprobación de un supervisor.', status: <StatusTag tone='review' label='Requiere aprobación' size='sm' /> }
}
export const WithoutAmount: Story = { args: { amount: null, caption: 'Selecciona al menos un producto para calcular el total.' } }
export const LargeAmount: Story = { args: { amount: '1234567890.99', caption: 'El importe nunca se parte: el contenedor decide el ancho.' } }
export const UnitedStates: Story = { args: { amount: '1250.5', currency: 'USD', label: 'Refund total' } }
