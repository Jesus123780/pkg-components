import type { Meta, StoryObj } from '@storybook/react'
import React, { useEffect, useRef, useState } from 'react'

import { CommitmentsLocator } from './index'
import type { CommitmentLocation, CommitmentLocatorData, CommitmentsLocatorProps } from './types'

const createdAt = '2026-12-03T12:15:00Z'
const updatedAt = '2026-12-03T13:30:00Z'
const entries: CommitmentLocation[] = [
  { key: 'WAITLIST:1', source: 'WAITLIST', outstanding: 2, since: createdAt, access: 'ALLOWED', reason: 'HANDLER', detail: { sessionId: 'pending-order-1298-with-long-reference', ticket: 'ESP-TIYPCZFDEXTRALARGO-012345678901', tableId: null, tableName: null, customerName: 'Cliente con un nombre largo para comprobar el diseño', reference: 'Pedido solicitado para recoger en el punto de venta', status: 'IN_PROGRESS', channel: 'POS', createdAt, updatedAt, handlers: [{ userId: 'u1', name: 'responsable.con.un.correo.muy.largo@example.com' }] } },
  { key: 'TABLE:2', source: 'TABLE', outstanding: 3, since: createdAt, access: 'ALLOWED', reason: 'HANDLER', detail: { sessionId: 'table-session-2', ticket: null, tableId: 't2', tableName: 'Mesa junto a la ventana del salón principal', customerName: 'Laura', reference: null, status: 'OPEN', channel: 'POS', createdAt, updatedAt, handlers: [{ userId: 'u2', name: 'Nombre y apellido del responsable de la mesa' }] } },
  { key: 'WAITLIST:3', source: 'WAITLIST', outstanding: 1, since: createdAt, access: 'DENIED', reason: 'OTHER_HANDLER', detail: null }
]
const locator: CommitmentLocatorData = { onHand: 9, available: 3, reserved: 6, managed: true, totalOutstanding: 6, deniedOutstanding: 1, viewerIsSuperAdmin: false, entries }
const base: CommitmentsLocatorProps = { show: true, onHide: () => {}, productName: 'Hamburguesas', locator, onOpenPending: () => {}, tableHref: id => `/tables?table=${id}`, now: Date.parse('2026-12-03T14:00:00Z'), liveConnected: true, lastUpdatedAt: updatedAt }
const meta = {
  tags: ['autodocs'],
  title: 'Organisms/CommitmentsLocator',
  component: CommitmentsLocator,
  args: base,
  parameters: {
    docs: {
      story: { inline: false, height: 440 },
      description: {
        component: 'Localiza los pedidos que tienen unidades apartadas de un producto. Usa el nombre de producto para que el usuario sepa qué inventario está consultando.\n\n' +
          'Compara un pedido con varios y revisa los ejemplos sin conexión, con error inicial y con existencias negativas. Una consulta fallida no indica que hayan desaparecido las reservas.'
      }
    },
    layout: 'fullscreen'
  }
} satisfies Meta<typeof CommitmentsLocator>
export default meta
type Story = StoryObj<typeof meta>
const Interactive = (args: CommitmentsLocatorProps) => {
  const [loading, setLoading] = useState(false)
  const [show, setShow] = useState(args.show)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => { setShow(args.show) }, [args.show])
  useEffect(() => () => { if (timer.current != null) clearTimeout(timer.current) }, [])
  return <><button type='button' onClick={() => setShow(true)}>Abrir localizador</button><CommitmentsLocator {...args} show={show} onHide={() => { setShow(false); args.onHide() }} loading={Boolean(args.loading) || loading} onRetry={() => { if (timer.current != null) clearTimeout(timer.current); setLoading(true); timer.current = setTimeout(() => setLoading(false), 600) }} /></>
}
export const MultipleOrders: Story = { render: args => <Interactive {...args} />, args: { productName: 'Hamburguesas con una descripción larga para pantalla pequeña' } }
export const SingleOrder: Story = { args: { locator: { ...locator, onHand: 3, available: 1, reserved: 2, totalOutstanding: 2, deniedOutstanding: 0, entries: [entries[0]] } } }
export const Loading: Story = { args: { locator: null, loading: true } }
export const Empty: Story = { args: { locator: { ...locator, available: 9, reserved: 0, totalOutstanding: 0, deniedOutstanding: 0, entries: [] } } }
export const Offline: Story = { args: { error: 'Revisa tu conexión.', liveConnected: false, onRetry: () => {} } }
export const InitialError: Story = { args: { locator: null, error: 'No se pudo conectar al servicio.', onRetry: () => {} } }
export const NegativeStock: Story = { args: { locator: { ...locator, onHand: 4, available: -2, inconsistent: true } } }
export const Restricted: Story = { args: { locator: { ...locator, totalOutstanding: 1, reserved: 1, available: 8, deniedOutstanding: 1, entries: [entries[2]] } } }
export const AdministrativeReview: Story = { args: { locator: { ...locator, viewerHasFullAccess: true, entries: [{ ...entries[0], anomaly: 'ORPHAN_RESERVATION', reason: 'ANOMALY_REVIEW' }] }, onReleaseAnomalies: async dryRun => ({ success: true, message: dryRun ? 'Se liberarían 2 unidades.' : 'Se liberaron 2 unidades.', released: 2, origins: [] }) } }
