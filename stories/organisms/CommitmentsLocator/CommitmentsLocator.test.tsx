import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href, ...rest }: { children: React.ReactNode, href: string } & Record<string, unknown>) => <a href={href} {...rest}>{children}</a>
}))
jest.mock('../AwesomeModal', () => ({
  AwesomeModal: ({ show, title, children }: { show: boolean, title: string, children: React.ReactNode }) =>
    show ? <div role='dialog' aria-label={title}>{children}</div> : null
}))
jest.mock('../../atoms', () => ({
  Icon: () => null,
  CopyToClipboard: ({ text, label }: { text: string, label: string }) => <button type='button' aria-label={label} data-text={text} />
}))
jest.mock('../../../helpers', () => ({ getGlobalStyle: (token: string) => `var(${token})` }))

// eslint-disable-next-line import/first
import { CommitmentsLocator, type CommitmentLocatorData } from './index'

const NOW = Date.parse('2026-11-30T12:00:00.000Z')
const locator: CommitmentLocatorData = {
  totalOutstanding: 4,
  deniedOutstanding: 1,
  viewerIsSuperAdmin: false,
  entries: [
    {
      key: 'TABLE:s-1',
      source: 'TABLE',
      outstanding: 3,
      since: '2026-11-30T11:40:00.000Z',
      access: 'ALLOWED',
      reason: 'HANDLER',
      detail: { tableId: 't-1', tableName: 'Mesa 1', sessionId: 's-1', ticket: null, customerName: null, reference: null, status: null, handlers: [{ userId: 'u1', name: 'Laura' }] }
    },
    { key: 'WAITLIST:o-1', source: 'WAITLIST', outstanding: 1, since: '2026-11-30T11:00:00.000Z', access: 'DENIED', reason: 'OTHER_HANDLER', detail: null }
  ]
}

const renderLocator = (props: Partial<React.ComponentProps<typeof CommitmentsLocator>> = {}): ReturnType<typeof render> => render(
  <CommitmentsLocator show onHide={jest.fn()} productName='Combo' locator={locator} now={NOW} tableHref={id => `/tables?table=${id}`} {...props} />
)

describe('CommitmentsLocator', () => {
  afterEach(cleanup)

  it('muestra la mesa visible con enlace, responsable y antigüedad', () => {
    renderLocator()
    expect(screen.getByRole('dialog', { name: 'Combo' })).toBeTruthy()
    expect(screen.getByText('Mesa 1')).toBeTruthy()
    expect(screen.getByText('hace 20 min').getAttribute('datetime')).toBe('2026-11-30T11:40:00.000Z')
    expect(screen.getByText('Laura')).toBeTruthy()
    const tableLink = screen.getByRole('link', { name: 'Ir a la mesa' })
    expect(tableLink.getAttribute('href')).toBe('/tables?table=t-1')
    expect(tableLink.hasAttribute('target')).toBe(false)
  })

  it('la fila denegada no muestra detalle e indica que no se puede ver', () => {
    renderLocator()
    expect(screen.getByText('Un pedido pendiente')).toBeTruthy()
    const noAccessTag = screen.getAllByText('Sin acceso')
      .find(node => node.closest('[data-tone]') !== null)
    expect(noAccessTag?.closest('[data-tone]')?.getAttribute('data-tone')).toBe('expired')
    expect(screen.getByRole('note').textContent).toMatch(/Lo atiende otro empleado/)
    expect(screen.getByText(/1 unidad sin acceso/)).toBeTruthy()
  })

  it('pendiente visible: abre la lista de espera', () => {
    const onOpenPending = jest.fn()
    renderLocator({
      onOpenPending,
      locator: {
        ...locator,
        deniedOutstanding: 0,
        entries: [{ ...locator.entries[1], access: 'ALLOWED', reason: 'CREATOR', detail: { tableId: null, tableName: null, sessionId: 'o-1', ticket: 'ESP-1', customerName: 'Ana', reference: null, status: 'IN_PROGRESS', createdAt: '2026-11-30T10:59:00Z', updatedAt: '2026-11-30T11:48:00Z', channel: 'POS', handlers: [{ userId: 'u2', name: 'ana@example.com' }] } }]
      }
    })
    expect(screen.getByText('ESP-1')).toBeTruthy()
    expect(screen.getByText('En curso').closest('[data-tone]')?.getAttribute('data-tone')).toBe('progress')
    expect(screen.getByRole('button', { name: 'Copiar identificador del pedido' }).getAttribute('data-text')).toBe('ESP-1')
    expect(screen.getByRole('button', { name: 'Copiar correo de ana@example.com' }).getAttribute('data-text')).toBe('ana@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Abrir pedido' }))
    expect(onOpenPending).toHaveBeenCalledWith('o-1')
    fireEvent.click(screen.getByText('Detalles'))
    expect(screen.getByText('Punto de venta')).toBeTruthy()
    expect(screen.getByText('Cliente')).toBeTruthy()
  })

  it('agrupa y filtra las reservas sin alterar el total ni mostrar datos restringidos', () => {
    renderLocator()
    expect(screen.getByRole('list', { name: 'Mesas' })).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Pedidos en espera' })).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: /Sin acceso/ }))
    expect(screen.queryByText('Mesa 1')).toBeNull()
    expect(screen.queryByRole('button', { name: /Copiar identificador/ })).toBeNull()
    expect(screen.getByText('4 unidades')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Buscar pedido'), { target: { value: 'Laura' } })
    expect(screen.getByText('Ningún pedido coincide con la búsqueda y el estado.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(screen.getByText('Mesa 1')).toBeTruthy()
  })

  it('conserva los pedidos mientras actualiza y avisa cuando falla la lectura', () => {
    const onRetry = jest.fn()
    const props = { show: true, onHide: jest.fn(), locator, now: NOW, onRetry }
    const { rerender } = render(<CommitmentsLocator {...props} loading />)

    expect(screen.getByText('Mesa 1')).toBeTruthy()
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Actualizar' }).disabled).toBe(true)
    expect(screen.getByText('Actualizando…')).toBeTruthy()

    rerender(<CommitmentsLocator {...props} error='Sin conexión' />)
    expect(screen.getByText('Actualización interrumpida')).toBeTruthy()
    expect(screen.getByText('Mesa 1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('estados: vacío, error con reintento y responsable desconocido', () => {
    const onRetry = jest.fn()
    const { rerender } = renderLocator({ locator: { totalOutstanding: 0, deniedOutstanding: 0, viewerIsSuperAdmin: false, entries: [] } })
    expect(screen.getByText('Ya no hay unidades de este producto en pedidos.')).toBeTruthy()
    rerender(<CommitmentsLocator show onHide={jest.fn()} locator={null} error='Sin conexión' onRetry={onRetry} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalled()
    rerender(<CommitmentsLocator show onHide={jest.fn()} now={NOW} locator={{ ...locator, entries: [{ ...locator.entries[1], reason: 'UNKNOWN_HANDLER' }] }} />)
    expect(screen.getByRole('note').textContent).toMatch(/No se pudo determinar quién lo atiende/)
    // ANOMALY_REVIEW never reads as "another employee", even without the anomaly kind.
    rerender(<CommitmentsLocator show onHide={jest.fn()} now={NOW} locator={{ ...locator, entries: [{ ...locator.entries[1], reason: 'ANOMALY_REVIEW' }] }} />)
    expect(screen.getByRole('note').textContent).toMatch(/revisión administrativa/)
  })
})

describe('CommitmentsLocator: existencias y anomalías', () => {
  afterEach(cleanup)

  it('cabecera Existencias / Disponibles / Reservadas, aviso de inconsistencia y fila anómala', () => {
    renderLocator({
      locator: {
        ...locator,
        onHand: 2,
        reserved: 4,
        available: -2,
        managed: true,
        inconsistent: true,
        entries: [{ ...locator.entries[1], key: 'TABLE:1', source: 'TABLE', reason: 'ANOMALY_REVIEW', anomaly: 'CLOSED_TABLE_WITH_ACTIVE_RESERVATIONS' }]
      }
    })
    expect(screen.getByText('Existencias').closest('dt')?.nextElementSibling?.textContent).toBe('2')
    expect(screen.getByText('Disponibles').closest('dt')?.nextElementSibling?.textContent).toBe('-2')
    expect(screen.getByRole('alert').textContent).toMatch(/más unidades apartadas que existencias/)
    expect(screen.getByText('Mesa cerrada con unidades apartadas')).toBeTruthy()
    expect(screen.getByText('Inconsistente').closest('[data-tone]')?.getAttribute('data-tone')).toBe('review')
    expect(screen.getByRole('note').textContent).toMatch(/revisión administrativa/)
  })
  it('las apartadas por daño se muestran aparte y solo cuando las hay', () => {
    const value = (label: string): string | null | undefined => screen.getByText(label).closest('dt')?.nextElementSibling?.textContent
    const { rerender } = render(<CommitmentsLocator show onHide={jest.fn()} now={NOW} locator={{ ...locator, managed: true, onHand: 10, reserved: 2, held: 3, available: 5 }} />)
    expect([value('Existencias'), value('Reservadas'), value('Apartadas'), value('Disponibles')]).toEqual(['10', '2', '3', '5'])
    rerender(<CommitmentsLocator show onHide={jest.fn()} now={NOW} locator={{ ...locator, managed: true, onHand: 10, reserved: 2, held: 0, available: 8 }} />)
    expect(screen.queryByText('Apartadas')).toBeNull()
  })
  it('anomalías con alcance completo: vista previa y luego liberar; sin alcance completo no se ofrece', async () => {
    const anomalous: CommitmentLocatorData = {
      ...locator,
      viewerHasFullAccess: true,
      entries: [{ ...locator.entries[0], key: 'TABLE:1', reason: 'FULL_ACCESS', anomaly: 'ORPHAN_RESERVATION' }]
    }
    const onReleaseAnomalies = jest.fn(async (dryRun: boolean) => dryRun
      ? { success: true, message: 'Se liberarían 3 unidades de 1 origen.', released: 3, origins: [{}] }
      : { success: true, message: 'Se liberaron 3 unidades.', released: 3, origins: [{}] })
    renderLocator({ locator: anomalous, onReleaseAnomalies })
    fireEvent.click(screen.getByText('Revisar y liberar reservas anómalas'))
    await waitFor(() => expect(screen.getByText(/Se liberarían 3 unidades/)).toBeTruthy())
    expect(onReleaseAnomalies).toHaveBeenLastCalledWith(true)
    fireEvent.click(screen.getByText('Liberar 3 unidades'))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Se liberaron 3 unidades.'))
    expect(onReleaseAnomalies).toHaveBeenLastCalledWith(false)
    cleanup()

    renderLocator({ locator: { ...anomalous, viewerHasFullAccess: false }, onReleaseAnomalies })
    expect(screen.queryByText('Revisar y liberar reservas anómalas')).toBeNull()
  })

  it('solo anomalías UNKNOWN_OWNER (origen vivo sin dueño): nunca se ofrece liberar', () => {
    const unknownOwner: CommitmentLocatorData = {
      ...locator,
      viewerHasFullAccess: true,
      entries: [{ ...locator.entries[0], key: 'TABLE:1', reason: 'FULL_ACCESS', anomaly: 'UNKNOWN_OWNER' }]
    }
    renderLocator({ locator: unknownOwner, onReleaseAnomalies: jest.fn() })
    expect(screen.queryByText('Revisar y liberar reservas anómalas')).toBeNull()
  })
})

describe('CommitmentsLocator: regresiones del rediseño', () => {
  afterEach(cleanup)

  it.each([
    [true, '4 unidades reservadas en 1 mesa y 1 pedido en espera'],
    [false, '4 unidades en 1 mesa y 1 pedido en espera']
  ])('titular según si el producto controla existencias (%s)', (managed, headline) => {
    renderLocator({ locator: { ...locator, managed } })
    expect(screen.getByText('4 unidades').closest('p')?.textContent).toBe(headline)
  })

  it('no renderiza ni permite buscar detalles denegados aunque el servidor los enviara por error', () => {
    const restricted = { ...locator.entries[0], access: 'DENIED' as const, reason: 'OTHER_HANDLER' as const }
    renderLocator({ locator: { ...locator, entries: [restricted, locator.entries[1]] } })
    expect(screen.queryByText('Laura')).toBeNull()
    expect(screen.queryByText('Mesa 1')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Ir a la mesa' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Buscar pedido'), { target: { value: 'Laura' } })
    expect(screen.getByText('Ningún pedido coincide con la búsqueda y el estado.')).toBeTruthy()
  })

  it('no afirma conexión en tiempo real sin confirmación del padre', () => {
    const { rerender } = renderLocator()
    expect(screen.getByText('Datos de la última consulta')).toBeTruthy()
    rerender(<CommitmentsLocator show onHide={jest.fn()} locator={locator} liveConnected now={NOW} />)
    expect(screen.getByText('Se actualiza en tiempo real')).toBeTruthy()
  })

  it('maneja una promesa rechazada sin bloquear la acción', async () => {
    const anomalous: CommitmentLocatorData = { ...locator, viewerHasFullAccess: true, entries: [{ ...locator.entries[0], anomaly: 'ORPHAN_RESERVATION' }] }
    const onReleaseAnomalies = jest.fn(async () => { throw new Error('network') })
    renderLocator({ locator: anomalous, onReleaseAnomalies })
    fireEvent.click(screen.getByText('Revisar y liberar reservas anómalas'))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/No se pudo completar/))
    fireEvent.click(screen.getByText('Volver a revisar'))
    expect(screen.getByText('Revisar y liberar reservas anómalas')).toBeTruthy()
  })
})
