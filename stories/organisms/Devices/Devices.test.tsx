import { render, screen } from '@testing-library/react'
import React from 'react'
import { Devices } from './index'
import { browserLabel, deviceKind, deviceTitle, known, prioritizeCurrentDevice, systemLabel } from './helpers'

jest.mock('../../../hooks/useDateFormatter', () => ({
  useDateFormatter: () => ({ formatDateTime: (value: string) => `fecha:${value}` })
}))

const base = {
  dId: 'd1',
  deviceId: 'fp-1',
  deviceName: 'Chrome en macOS',
  type: 'Desktop',
  family: 'Chrome',
  version: '131.0.0.0',
  os: 'macOS',
  shortName: '',
  model: null,
  ip: '10.0.0.5',
  dState: 0,
  createdAt: '2026-12-08T18:59:00.000Z',
  updatedAt: '2026-12-08T20:00:00.000Z'
}

describe('helpers de dispositivos', () => {
  it('oculta valores desconocidos', () => {
    expect([known('Unknown'), known(' '), known(null), known(' Chrome ')]).toEqual([null, null, null, 'Chrome'])
  })
  it('tipo de dispositivo desde type o sistema', () => {
    expect([deviceKind('Tablet'), deviceKind(null, 'iOS'), deviceKind('Unknown', 'Windows')]).toEqual(['Tablet', 'Mobile', 'Desktop'])
  })
  it('título, navegador y sistema legibles; filas antiguas sin datos del servidor', () => {
    expect(deviceTitle({ deviceName: 'Unknown', family: 'Chrome', os: 'MacOS' })).toBe('Chrome en MacOS')
    expect(browserLabel('Chrome', '131.0.0.0')).toBe('Chrome 131')
    expect(systemLabel('Android', '14')).toBe('Android 14')
    expect(systemLabel('MacOS', 'Apple M4')).toBe('MacOS')
  })
  it('el dispositivo actual va primero sin alterar el resto', () => {
    const list = [{ deviceId: 'a' }, { deviceId: 'b' }, { deviceId: 'c' }]
    expect(prioritizeCurrentDevice(list, 'c').map(d => d.deviceId)).toEqual(['c', 'a', 'b'])
    expect(prioritizeCurrentDevice(list, '')).toBe(list)
  })
})

describe('<Devices />', () => {
  it('muestra detalles con etiquetas y marca el dispositivo actual', () => {
    render(<Devices data={[{ ...base, dId: 'd2', deviceId: 'fp-2', deviceName: 'Safari en iPhone', type: 'Mobile' }, base]} deviceId='fp-1' loading={false} />)
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveAttribute('aria-current', 'true')
    expect(items[0]).toHaveTextContent('Chrome en macOS')
    expect(items[0]).toHaveTextContent('Este dispositivo')
    expect(items[0]).toHaveTextContent('Chrome 131')
    expect(items[0]).toHaveTextContent('10.0.0.5')
    expect(items[0]).toHaveTextContent('fecha:2026-12-08T20:00:00.000Z')
    expect(items[1]).not.toHaveAttribute('aria-current')
    expect(screen.queryByText(/Unknown/)).toBeNull()
  })
  it('estado vacío', () => {
    render(<Devices data={[]} deviceId={null} loading={false} />)
    expect(screen.getByText('Aún no hay dispositivos registrados.')).toBeInTheDocument()
  })
})
