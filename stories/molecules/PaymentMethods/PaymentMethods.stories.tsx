import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { PaymentMethods, type Methods } from './index'

const methods: Methods[] = [
  { id: 'cash', name: 'Efectivo', icon: 'IconDollar' },
  { id: 'card', name: 'Tarjeta (datáfono externo)', icon: 'IconCreditCard' },
  { id: 'transfer', name: 'Transferencia bancaria', icon: 'IconTransfer' },
  { id: 'nequi', name: 'Nequi', icon: 'IconWallet' }
]

const meta: Meta<typeof PaymentMethods> = {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Permite elegir un medio de pago. Cada método lleva `id`, `name` e `icon`. La selección emite `PAYMENT_METHOD` con el identificador en `payload`.\n\n' +
          'Devuelve el identificador elegido en `payId`. Usa `layout="grid"` para nombres largos y prueba las flechas, Inicio y Fin dentro del grupo.'
      }
    }
  },
  title: 'molecules/PaymentMethods',
  component: PaymentMethods,
  args: { methods, dispatch: () => undefined }
}
export default meta
type Story = StoryObj<typeof PaymentMethods>

const Stateful = (args: React.ComponentProps<typeof PaymentMethods>): React.ReactElement => {
  const [payId, setPayId] = React.useState(args.payId ?? '')
  return <PaymentMethods {...args} payId={payId} dispatch={action => { setPayId(String(action?.payload ?? '')) }} />
}

export const Carousel: Story = { render: args => <Stateful {...args} /> }

/** Checkout: nombres completos, radio group con flechas, check en el seleccionado. */
export const Grid: Story = { args: { layout: 'grid', payId: 'cash' }, render: args => <div style={{ maxWidth: 380 }}><Stateful {...args} /></div> }

/** 280 px: una columna, sin scroll horizontal ni truncado. */
export const GridNarrow: Story = { args: { layout: 'grid', payId: 'card' }, render: args => <div style={{ width: 280 }}><Stateful {...args} /></div> }
