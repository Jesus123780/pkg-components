import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import React from 'react'
import { PairedDeviceList, platformKind, type PairedDeviceView } from './index'

jest.mock('../../../hooks/useDateFormatter', () => ({
  useDateFormatter: () => ({
    formatDateTime: (value: string) => `fecha:${value}`,
    formatRelative: (value: string) => `rel:${value}`
  })
}))

const active: PairedDeviceView = {
  id: 'd1',
  name: 'Tablet entrada',
  userAgent: 'Chrome en Android',
  lastIp: '192.168.10.20',
  lastSeenAt: '2026-12-20T10:00:00Z',
  createdAt: '2026-12-19T10:00:00Z',
  revokedAt: null,
  activeUsers: []
}
const revoked: PairedDeviceView = { ...active, id: 'd2', name: 'Caja vieja', revokedAt: '2026-12-20T11:00:00Z' }
const expand = (name: string): void => {
  fireEvent.click(within(screen.getByRole('heading', { name }).closest('li') as HTMLElement).getByRole('button', { name: /Ver detalles/ }))
}

describe('PairedDeviceList', () => {
  it('summarises pairing, session and confirmed connection without claiming presence', () => {
    render(<PairedDeviceList devices={[{ ...active, current: true, activeUsers: [{ userId: 'u1', name: 'Valeria', email: 'v@x.co' }] }, { ...active, id: 'd3', name: 'Caja libre', lastSeenAt: null }]} />)
    const [first, second] = screen.getAllByRole('listitem')
    expect(first).toHaveAttribute('aria-current', 'true')
    expect(first).toHaveTextContent('Este dispositivo')
    expect(first).toHaveTextContent('Vinculado')
    expect(first).toHaveTextContent('Chrome en Android')
    expect(first).toHaveTextContent('Sesión de Valeria')
    expect(first).toHaveTextContent('Última conexión confirmada rel:2026-12-20T10:00:00Z')
    expect(first).not.toHaveTextContent(/en línea/i)
    expect(second).toHaveTextContent('Sin sesión abierta')
    expect(second).toHaveTextContent('Aún no se ha conectado')
  })

  it('identifies the device type only with sufficient signals', () => {
    expect(platformKind('Safari en iPhone')).toBe('Mobile')
    expect(platformKind('Safari en iPad')).toBe('Tablet')
    expect(platformKind('Chrome en Windows')).toBe('Desktop')
    expect(platformKind('Chrome en Android')).toBe('Generic')
    expect(platformKind('Safari en iOS')).toBe('Generic')
    expect(platformKind(null)).toBe('Generic')
  })

  it('expands grouped details with exact dates and a controlled disclosure', () => {
    render(<PairedDeviceList devices={[{ ...active, activeUsers: [{ userId: 'u1', name: 'JesuPapu', email: 'jesu@x.co', lastActiveAt: '2026-12-21T04:15:39Z' }, { userId: 'u2', name: null, email: 'temp@x.co', temporary: true }] }]} />)
    const toggle = screen.getByRole('button', { name: 'Ver detalles de Tablet entrada' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).toHaveAttribute('aria-hidden', 'true')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveTextContent('Ocultar detalles')
    expect(screen.getByRole('region', { name: 'Conexión' })).toHaveTextContent('192.168.10.20')
    expect(screen.getByRole('region', { name: 'Conexión' })).toHaveTextContent('fecha:2026-12-20T10:00:00Z (rel:2026-12-20T10:00:00Z)')
    expect(screen.getByRole('region', { name: 'Historial' })).toHaveTextContent('fecha:2026-12-19T10:00:00Z')
    const sessions = screen.getByRole('region', { name: 'Sesiones en Tablet entrada' })
    expect(sessions).toHaveTextContent('JesuPapu')
    expect(sessions).toHaveTextContent('jesu@x.co')
    expect(sessions).toHaveTextContent('temp@x.co')
    expect(sessions).toHaveTextContent('Acceso temporal')
  })

  it('revokes only after a named confirmation that explains the effect', async () => {
    const onRevoke = jest.fn(async () => true)
    render(<PairedDeviceList canManage devices={[{ ...active, activeUsers: [{ userId: 'u1', name: 'Valeria' }] }, revoked]} onRevoke={onRevoke} revokeNote='No podrá ingresar sin vincularse.' />)
    // Revoked devices offer no actions.
    expand('Caja vieja')
    expect(screen.queryByRole('button', { name: 'Revocar Caja vieja' })).not.toBeInTheDocument()

    expand('Tablet entrada')
    fireEvent.click(screen.getByRole('button', { name: 'Revocar Tablet entrada' }))
    expect(onRevoke).not.toHaveBeenCalled()
    const confirm = screen.getByRole('group', { name: /Confirmar revocación de Tablet entrada/ })
    expect(confirm).toHaveTextContent('Se cerrarán las sesiones abiertas en este dispositivo (Valeria)')
    expect(confirm).toHaveTextContent('No podrá ingresar sin vincularse.')
    expect(confirm).toHaveTextContent('volver a vincularlo')
    fireEvent.click(within(confirm).getByRole('button', { name: 'Revocar dispositivo' }))
    expect(onRevoke).toHaveBeenCalledWith('d1')
    await waitFor(() => { expect(screen.queryByRole('group', { name: /Confirmar revocación/ })).not.toBeInTheDocument() })
  })

  it('keeps the confirmation open to retry a failed revoke, and blocks duplicates while busy', async () => {
    const onRevoke = jest.fn(async () => false)
    const { rerender } = render(<PairedDeviceList canManage devices={[active]} onRevoke={onRevoke} />)
    expand('Tablet entrada')
    fireEvent.click(screen.getByRole('button', { name: 'Revocar Tablet entrada' }))
    fireEvent.click(screen.getByRole('button', { name: 'Revocar dispositivo' }))
    await waitFor(() => { expect(onRevoke).toHaveBeenCalledTimes(1) })
    rerender(<PairedDeviceList actionError={{ id: 'd1', action: 'revoke', message: 'No pudimos revocarlo.' }} canManage devices={[active]} onRevoke={onRevoke} />)
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos revocarlo.')
    rerender(<PairedDeviceList actionError={{ id: 'd1', action: 'revoke', message: 'No pudimos revocarlo.' }} busyId='d1' canManage devices={[active]} onRevoke={onRevoke} />)
    expect(screen.getByRole('button', { name: /Reintentar/ })).toBeDisabled()
  })

  it('warns that revoking the current device ends this session', () => {
    render(<PairedDeviceList canManage devices={[{ ...active, current: true }]} />)
    expand('Tablet entrada')
    fireEvent.click(screen.getByRole('button', { name: 'Revocar Tablet entrada' }))
    expect(screen.getByRole('group', { name: /Confirmar revocación/ })).toHaveTextContent('tu sesión aquí se cerrará')
  })

  it('renames with a bounded name and keeps what was typed when it fails', async () => {
    const onRename = jest.fn(async () => false)
    render(<PairedDeviceList actionError={{ id: 'd1', action: 'rename', message: 'No pudimos renombrarlo.' }} canManage devices={[active]} onRename={onRename} />)
    expand('Tablet entrada')
    fireEvent.click(screen.getByRole('button', { name: 'Renombrar Tablet entrada' }))
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'x' } })
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    fireEvent.change(input, { target: { value: '  Caja 2 ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => { expect(onRename).toHaveBeenCalledWith('d1', 'Caja 2') })
    expect(screen.getByRole('textbox')).toHaveValue('  Caja 2 ')
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos renombrarlo.')

    onRename.mockResolvedValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await screen.findByRole('button', { name: 'Renombrar Tablet entrada' })
  })

  it('tells loading, error (with retry) and empty apart', () => {
    const onRetry = jest.fn()
    const { rerender } = render(<PairedDeviceList devices={[]} loading />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
    rerender(<PairedDeviceList devices={[]} error onRetry={onRetry} />)
    expect(screen.getByText('No pudimos cargar los dispositivos')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalled()
    rerender(<PairedDeviceList devices={[]} emptyTitle='Sin dispositivos revocados' />)
    expect(screen.getByText('Sin dispositivos revocados')).toBeInTheDocument()
  })

  it('the main computer has permanent access: no pairing, no actions, last sign-ins', () => {
    render(<PairedDeviceList canManage devices={[
      { id: 'main', name: 'Equipo principal', main: true, current: true, createdAt: '', revokedAt: '2026-12-02T00:00:00Z', activeUsers: [{ userId: 'u1', name: 'Dueño', lastActiveAt: '2026-12-21T00:00:00Z' }] }
    ]} onRename={jest.fn()} onRevoke={jest.fn()} />)
    const row = screen.getByRole('listitem')
    expect(row).toHaveTextContent('Acceso permanente')
    expect(row).toHaveTextContent('Este dispositivo')
    expect(row).toHaveTextContent('Última actividad rel:2026-12-21T00:00:00Z')
    expect(row).not.toHaveTextContent('Vinculado')
    expect(row).not.toHaveTextContent('Revocado')
    expand('Equipo principal')
    expect(screen.queryByRole('button', { name: /revocar|renombrar/i })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Sesiones en Equipo principal' })).toHaveTextContent('Últimos ingresosDueño')
  })

  it('names the list (e.g. the revoked tab) and hides live sessions of revoked devices', () => {
    render(<PairedDeviceList ariaLabel='Dispositivos revocados' devices={[{ ...revoked, activeUsers: [{ userId: 'u3', name: 'Oculto' }] }]} />)
    expect(screen.getByRole('list', { name: 'Dispositivos revocados' })).toHaveTextContent('Revocado rel:2026-12-20T11:00:00Z')
    expand('Caja vieja')
    expect(screen.queryByText('Oculto')).not.toBeInTheDocument()
  })
})
