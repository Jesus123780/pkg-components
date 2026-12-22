import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { Devices } from './index'
import { browserLabel, deviceKind, deviceTitle, known, prioritizeCurrentDevice, systemLabel } from './helpers'

jest.mock('../../../hooks/useDateFormatter', () => ({
  useDateFormatter: () => ({ formatDateTime: (value: string) => `fecha:${value}`, formatRelative: (value: string) => `hace:${value}` })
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
  it('a primera vista: nombre, último acceso y cuenta; el resto se despliega sin perderse', () => {
    render(<Devices data={[{ ...base, userEmail: 'ana@x.co' }]} deviceId='otro' loading={false} />)
    const toggle = screen.getByRole('button', { name: /Chrome en macOS/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveTextContent('Último acceso: Hace:2026-12-08T20:00:00.000Z')
    expect(toggle).toHaveTextContent('ana@x.co')
    expect(toggle).not.toHaveTextContent('10.0.0.5')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Registrado')).toBeInTheDocument()
    expect(screen.getByText('fecha:2026-12-08T18:59:00.000Z')).toBeInTheDocument()
  })
  it('no repite navegador ni sistema cuando el nombre ya los dice; sí cuando aportan la versión', () => {
    render(<Devices data={[{ ...base, version: null, shortName: '14', os: 'Android', deviceName: 'Chrome en Android' }]} deviceId='otro' loading={false} />)
    expect(screen.queryByText('Navegador')).toBeNull()
    expect(screen.getByText('Sistema')).toBeInTheDocument()
    expect(screen.getByText('Android 14')).toBeInTheDocument()
    expect(screen.getByText('Computador')).toBeInTheDocument()
  })
  it('estado vacío', () => {
    render(<Devices data={[]} deviceId={null} loading={false} />)
    const empty = screen.getByRole('status')
    expect(empty).toHaveAttribute('data-reason', 'no-data')
    expect(empty).toHaveTextContent('Sin dispositivos registrados')
    expect(empty).toHaveTextContent('Aquí aparecerán los dispositivos vinculados a tu comercio.')
  })
  it('error de consulta: no se presenta como lista vacía', () => {
    render(<Devices data={[]} deviceId={null} error loading={false} />)
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar los dispositivos')
    expect(screen.queryByText('Sin dispositivos registrados')).not.toBeInTheDocument()
  })
  it('carga: no muestra estado vacío ni error', () => {
    const { container } = render(<Devices data={[]} deviceId={null} error loading />)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('lists the same browser once per account, with who signed in; only the viewer\'s entry is current', () => {
    const base = { deviceId: 'fp-1', deviceName: 'Chrome en Android', type: 'Mobile', os: 'Android', dState: 0, createdAt: '2026-12-20T10:00:00Z' }
    render(<Devices data={[
      { ...base, dId: 'a', userId: 'u1', userName: 'Dueño', ip: '::ffff:192.168.10.12', mine: false },
      { ...base, dId: 'b', userId: 'u2', userName: null, userEmail: 'ana@x.co', mine: true }
    ]} deviceId='fp-1' loading={false} />)

    const cards = screen.getAllByRole('listitem')
    expect(cards).toHaveLength(2)
    const current = cards.find(card => card.getAttribute('aria-current') === 'true')
    expect(current).toHaveTextContent('ana@x.co')
    expect(screen.getAllByText('Este dispositivo')).toHaveLength(1)
    expect(screen.getAllByText('Dueño').length).toBeGreaterThan(0)
    expect(screen.getByText('192.168.10.12')).toBeInTheDocument()
  })
})
