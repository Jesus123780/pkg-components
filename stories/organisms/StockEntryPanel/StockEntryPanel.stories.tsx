import type { Meta, StoryObj } from '@storybook/react'

import { StockEntryPanel } from './index'

const meta = {
  title: 'Organisms/StockEntryPanel',
  component: StockEntryPanel,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: { currentStock: 8, onConfirm: () => true }
} satisfies Meta<typeof StockEntryPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** El origen elegido propone otros que podrían ser el correcto: un clic lo cambia. */
export const Alternatives: Story = {
  args: {
    defaultOrigin: 'COUNT',
    origins: [
      { id: 'PURCHASE', kind: 'link', icon: 'IconInvoice', title: 'Las compré', description: 'A un proveedor.', actionLabel: 'Registrar la compra' },
      { id: 'OPENING', icon: 'IconStockValuation', title: 'Ya las tenía al empezar', description: 'Ya estaban pagadas.', cost: 'required' },
      {
        id: 'COUNT',
        icon: 'IconInventory',
        title: 'Las encontré al contar',
        description: 'Había más de las que decía el sistema.',
        note: 'required',
        effect: 'Este producto aún no tiene costo.',
        alternativesLabel: '¿Es alguna de estas?',
        alternatives: [{ id: 'PURCHASE', label: 'Las compré' }, { id: 'OPENING', label: 'Ya las tenía al empezar' }]
      }
    ]
  }
}
