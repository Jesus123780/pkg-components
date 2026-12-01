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
  Button: ({ children, onClick }: { children: React.ReactNode, onClick: () => void }) => <button type='button' onClick={onClick}>{children}</button>,
  StatusTag: ({ label, tone }: { label: string, tone: string }) => <span data-tone={tone}>{label}</span>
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
    expect(screen.getByRole('dialog', { name: 'Unidades en pedidos · Combo' })).toBeTruthy()
    expect(screen.getByText('Mesa 1')).toBeTruthy()
    expect(screen.getByText('3 unidades · hace 20 min')).toBeTruthy()
    expect(screen.getByText('Laura')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ir a la mesa' }).getAttribute('href')).toBe('/tables?table=t-1')
    // Otra pestaña: en el POS el modal tapa /tables y se perdería la venta en curso.
    expect(screen.getByRole('link', { name: 'Ir a la mesa' }).getAttribute('target')).toBe('_blank')
    expect(screen.getByRole('link', { name: 'Ir a la mesa' }).getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('la fila denegada no muestra detalle e indica que no se puede ver', () => {
    renderLocator()
    expect(screen.getByText('Un pedido pendiente')).toBeTruthy()
    expect(screen.getByText('Sin acceso').getAttribute('data-tone')).toBe('expired')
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
        entries: [{ ...locator.entries[1], access: 'ALLOWED', reason: 'CREATOR', detail: { tableId: null, tableName: null, sessionId: 'o-1', ticket: 'ESP-1', customerName: 'Ana', reference: null, status: 'IN_PROGRESS', handlers: [] } }]
      }
    })
    expect(screen.getByText('Pendiente ESP-1')).toBeTruthy()
    expect(screen.getByText('En curso').getAttribute('data-tone')).toBe('progress')
    fireEvent.click(screen.getByRole('button', { name: 'Abrir pendientes' }))
    expect(onOpenPending).toHaveBeenCalled()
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
    expect(screen.getByText('Existencias').nextSibling?.textContent).toBe('2')
    expect(screen.getByText('Disponibles').nextSibling?.textContent).toBe('-2')
    expect(screen.getByRole('alert').textContent).toMatch(/más unidades apartadas que existencias/)
    expect(screen.getByText('Mesa cerrada con unidades apartadas')).toBeTruthy()
    expect(screen.getByText('Inconsistente').getAttribute('data-tone')).toBe('review')
    expect(screen.getByRole('note').textContent).toMatch(/revisión administrativa/)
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
