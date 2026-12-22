import type { Meta, StoryObj } from '@storybook/react'
import { PairedDeviceList } from './index'

const meta: Meta<typeof PairedDeviceList> = {
  title: 'organisms/PairedDeviceList',
  component: PairedDeviceList,
  args: {
    canManage: true,
    devices: [
      { id: 'd1', name: 'Caja principal', userAgent: 'Chrome en Windows', lastIp: '192.168.10.12', lastSeenAt: new Date().toISOString(), createdAt: '2026-12-10T10:00:00Z', current: true, activeUsers: [{ userId: 'u1', name: 'Dueño', email: 'dueno@remo.co', lastActiveAt: new Date().toISOString() }] },
      { id: 'd2', name: 'Tablet entrada', userAgent: 'Chrome en Android', lastIp: '192.168.10.20', lastSeenAt: '2026-12-20T09:00:00Z', createdAt: '2026-12-15T10:00:00Z', activeUsers: [{ userId: 'u2', name: 'Ana', email: 'ana@remo.co', temporary: true, lastActiveAt: '2026-12-20T09:00:00Z' }] },
      { id: 'd3', name: 'Celular mesero', userAgent: 'Safari en iPhone', lastIp: '192.168.10.31', createdAt: '2026-12-01T10:00:00Z', revokedAt: '2026-12-18T10:00:00Z' }
    ]
  }
}
export default meta

type Story = StoryObj<typeof PairedDeviceList>

export const ConAcciones: Story = {}
export const SoloLectura: Story = { args: { canManage: false } }
export const Vacio: Story = { args: { devices: [] } }
export const Error: Story = { args: { devices: [], error: true, onRetry: () => undefined } }
export const EquipoPrincipal: Story = {
  args: { devices: [{ id: 'main', name: 'Equipo principal', main: true, current: true, createdAt: '', activeUsers: [{ userId: 'u1', name: 'Dueño', email: 'dueno@remo.co', lastActiveAt: new Date().toISOString() }] }] }
}
export const ErrorDeAccion: Story = { args: { actionError: { id: 'd2', action: 'revoke', message: 'No pudimos revocar el dispositivo. Vuelve a intentarlo.' } } }
export const Cargando: Story = { args: { loading: true } }
