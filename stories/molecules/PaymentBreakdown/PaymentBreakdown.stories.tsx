import type { Meta, StoryObj } from '@storybook/react'

import { PaymentBreakdown } from './index'

const meta = {
  tags: ['autodocs'],
  title: 'molecules/PaymentBreakdown',
  component: PaymentBreakdown,
  parameters: {
    docs: {
      description: {
        component: 'Desglosa un pago con el método, el total de la venta y el importe recibido. Mantén la misma moneda en todo el desglose.\n\n' +
          'Compara efectivo con redondeo, cambio, tarjeta y pago mixto. En **Incomplete Data**, observa qué datos faltan antes de interpretar una diferencia como cero.'
      }
    },
    layout: 'padded'
  },
  decorators: [(Story: React.ComponentType) => <div style={{ maxWidth: 360 }}><Story /></div>]
} satisfies Meta<typeof PaymentBreakdown>

export default meta
type Story = StoryObj<typeof meta>

export const CashWithRounding: Story = {
  args: {
    kind: 'cash',
    methodName: 'Efectivo',
    currency: 'COP',
    saleTotal: '187306.74',
    collected: '187300.00',
    rounding: { amount: '-6.74', note: 'La venta es de $ 187.306,74 y se cobraron $ 187.300 en efectivo. La diferencia se registró como redondeo (cuenta 5395).' },
    change: { applies: true, amount: '0.00' },
    status: { tone: 'success', label: 'Pagado' },
    trace: { reference: 'T-68099307', account: '5395', registeredAt: '4 dic 2026, 07:19' }
  }
}

export const CashWithChange: Story = {
  args: {
    kind: 'cash',
    methodName: 'Efectivo',
    currency: 'COP',
    saleTotal: '45000.00',
    collected: '45000.00',
    received: '50000.00',
    change: { applies: true, amount: '5000.00' },
    status: { tone: 'success', label: 'Pagado' }
  }
}

export const Card: Story = {
  args: {
    kind: 'card',
    methodName: 'Tarjeta',
    currency: 'COP',
    saleTotal: '32500.00',
    collected: '32500.00',
    change: { applies: false, amount: null },
    trace: { reference: 'AUT-449120', movementId: 'MOV-88213' }
  }
}

export const Mixed: Story = {
  args: {
    kind: 'mixed',
    methodName: 'Mixto',
    currency: 'COP',
    saleTotal: '120000.00',
    collected: '120000.00',
    lines: [
      { key: 'cash', label: 'Efectivo', amount: '70000.00' },
      { key: 'card', label: 'Tarjeta', amount: '50000.00' }
    ],
    change: { applies: true, amount: null, reviewRequired: true }
  }
}

export const IncompleteData: Story = {
  args: {
    kind: 'other',
    methodName: 'No registrado',
    currency: 'COP',
    saleTotal: '18000.00',
    collected: null,
    received: null,
    change: { applies: false, amount: null },
    trace: { reference: null, account: null }
  }
}
