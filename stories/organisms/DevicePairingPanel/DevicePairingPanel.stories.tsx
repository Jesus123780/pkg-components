import type { Meta, StoryObj } from '@storybook/react'
import React, { useState } from 'react'
import { Button } from '../../atoms/Button'
import { DevicePairingDialog, DevicePairingPanel, type DevicePairingDialogState } from './index'

const ADDRESS = 'http://192.168.10.11:4810'

const meta: Meta<typeof DevicePairingPanel> = {
  title: 'organisms/DevicePairingPanel',
  component: DevicePairingPanel,
  args: { address: ADDRESS, addressStatus: 'ready' }
}
export default meta

type Story = StoryObj<typeof DevicePairingPanel>

export const ConDireccion: Story = {}
export const Consultando: Story = { args: { address: null, addressStatus: 'pending' } }
export const SinRedLocal: Story = { args: { address: null, addressStatus: 'unavailable' } }
export const FalloAlConsultar: Story = { args: { address: null, addressStatus: 'failed' } }

const DialogDemo = ({ initial }: { initial: DevicePairingDialogState }): React.ReactElement => {
  const [open, setOpen] = useState(true)
  return (
    <>
      <Button onClick={() => { setOpen(true) }} primary width='auto'>Abrir</Button>
      <DevicePairingDialog
        error='No pudimos generar el código. Comprueba la conexión y vuelve a intentarlo.'
        onClose={() => { setOpen(false) }}
        onRegenerate={() => undefined}
        open={open}
        pairedName='Caja del salón'
        pairing={{ code: 'S7CGYSQY', url: `${ADDRESS}/pair#code=S7CGYSQY`, expiresAt: Date.now() + 597_000 }}
        state={initial}
      />
    </>
  )
}

export const VentanaCodigo: Story = { render: () => <DialogDemo initial='ready' /> }
export const VentanaVinculado: Story = { render: () => <DialogDemo initial='paired' /> }
export const VentanaError: Story = { render: () => <DialogDemo initial='error' /> }
