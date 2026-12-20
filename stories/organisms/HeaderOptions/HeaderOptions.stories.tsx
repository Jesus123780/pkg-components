import { userEvent, within } from '@storybook/test'
import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'

import type { FinancialActivityEntry } from '../../molecules'
import { Options } from './index'

const now = Date.now()
const hoursAgo = (hours: number): string => new Date(now - hours * 3_600_000).toISOString()

const activity: FinancialActivityEntry[] = [
  { id: 'r1', kind: 'REFUND_COMPLETED', scope: 'TOTAL', cancellation: false, saleReference: 'T-96491141', amountMinor: '108678', methodName: 'Efectivo', occurredAt: hoursAgo(0.5), actorName: 'juvinaojesusd@gmail.com', reason: 'sfasdfasdfasdfas' },
  { id: 'r2', kind: 'REFUND_PENDING', scope: 'PARTIAL', cancellation: false, saleReference: 'T-20479661', amountMinor: '33369', methodName: 'Transferencia bancaria Bancolombia', occurredAt: hoursAgo(2), actorName: 'Ana María Rodríguez de la Torre', reason: 'El cliente reporta que el producto llegó en mal estado y solicita la devolución del valor pagado por transferencia.' },
  { id: 'r3', kind: 'REFUND_COMPLETED', scope: 'TOTAL', cancellation: true, saleReference: 'T-20479662', amountMinor: '1250000000', methodName: 'Tarjeta', occurredAt: hoursAgo(26), actorName: null, actorId: 'usr_01HZXK8Q2', reason: '' },
  { id: 'r4', kind: 'REFUND_REJECTED', scope: null, cancellation: false, saleReference: 'T-55102233', amountMinor: '45000', methodName: null, occurredAt: hoursAgo(80), actorName: 'Caja 2', reason: 'Fuera del plazo de devolución' },
  { id: 'r5', kind: 'ORDER_CANCELLED_UNPAID', scope: null, cancellation: true, saleReference: 'PED-2026-000000012345678', amountMinor: '0', methodName: null, occurredAt: hoursAgo(120), actorName: 'Pedro', reason: '' }
]

const meta = {
  tags: ['autodocs'],
  title: 'organisms/HeaderOptions',
  component: Options,
  parameters: {
    layout: 'fullscreen',
    docs: { story: { inline: false, height: 760 } }
  },
  decorators: [(Story) => <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: 16, minHeight: 740 }}><Story /></div>],
  args: {
    countOrders: 3,
    theme: 'light',
    toggleTheme: () => {},
    onClickLogout: () => {},
    setIsOpenOrder: () => {},
    pushNotificationSupported: true,
    userConsent: 'granted',
    userSubscription: Object.create(null) as PushSubscription,
    pushServerSubscriptionId: null,
    financialActivity: activity,
    onOpenSale: () => {},
    activitySeenKey: 'storybook:activity:seen'
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Abrir notificaciones/ }))
  }
} satisfies Meta<typeof Options>

export default meta
type Story = StoryObj<typeof meta>

export const PushIncompleto: Story = {}

export const PushActivo: Story = {
  args: { pushServerSubscriptionId: 'sub-1', onClickSendNotification: () => {} }
}

export const PushDesactivado: Story = {
  args: { userConsent: 'default', userSubscription: null }
}

export const PushBloqueado: Story = {
  args: { userConsent: 'denied', userSubscription: null, errorPush: new Error('No se pudo registrar el dispositivo en el servidor.') }
}

export const Cargando: Story = {
  args: { financialActivity: [], financialActivityLoading: true, pushServerSubscriptionId: 'sub-1' }
}

export const SinActividad: Story = {
  args: { financialActivity: [], pushServerSubscriptionId: 'sub-1' }
}
