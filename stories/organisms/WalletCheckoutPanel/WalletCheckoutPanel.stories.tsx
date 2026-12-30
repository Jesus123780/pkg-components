import type { Meta, StoryObj } from '@storybook/react'

import { WalletCheckoutPanel } from './index'

const noop = (): void => undefined

const meta: Meta<typeof WalletCheckoutPanel> = {
  title: 'organisms/WalletCheckoutPanel',
  component: WalletCheckoutPanel,
  tags: ['autodocs'],
  args: {
    state: 'waiting',
    totalMinor: '4580000',
    receivedMinor: '0',
    outstandingMinor: '4580000',
    qrAmountMinor: '4580000',
    qrValue: 'CODIGO-DE-EJEMPLO-SIN-VALOR',
    reference: 'T-52285375',
    test: true,
    onRefresh: noop,
    onNextQr: noop,
    onRelease: noop,
    onRetrySale: noop
  },
  decorators: [Story => <div style={{ maxWidth: 380 }}><Story /></div>]
}

export default meta
type Story = StoryObj<typeof WalletCheckoutPanel>

export const Esperando: Story = {}
export const Generando: Story = { args: { state: 'requesting', qrValue: null } }
export const Abono: Story = { args: { state: 'next', totalMinor: '5000000', receivedMinor: '2000000', outstandingMinor: '3000000', qrValue: null } }
export const SinRespuesta: Story = { args: { state: 'unconfirmed', qrValue: null } }
export const RequiereReverso: Story = { args: { state: 'reversal', qrValue: null } }
export const Reversando: Story = { args: { state: 'reversing', qrValue: null } }
export const PorRevisar: Story = { args: { state: 'review', qrValue: null } }
export const Registrando: Story = { args: { state: 'registering', receivedMinor: '4580000', outstandingMinor: '0', qrValue: null } }
export const SinRegistrar: Story = { args: { state: 'unregistered', receivedMinor: '4580000', outstandingMinor: '0', qrValue: null, problem: 'La caja está cerrada.' } }
const TERMS = { holderName: 'Ana Ruiz', businessName: 'Tienda Ana', phone: '3000000001', businessKey: '0012345678', allowPartial: true, requireReference: true, canConfirm: true }
export const QrDelComercio: Story = { args: { state: 'manual', test: false, manual: TERMS, onConfirm: async () => true, onShowCustomer: noop } }
export const QrDelComercioSinPermiso: Story = { args: { state: 'manual', test: false, manual: { ...TERMS, canConfirm: false } } }
