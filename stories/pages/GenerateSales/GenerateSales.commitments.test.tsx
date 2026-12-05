import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { GenerateSales } from './index'

// jest.mock se eleva sobre los imports. ProductsView y el localizador son dobles:
// el test cubre solo el cableado de GenerateSales.
// swiper se publica como ESM y jest no lo transforma.
jest.mock('swiper', () => ({ __esModule: true, default: { use: () => undefined } }))
jest.mock('swiper/react', () => ({ Swiper: () => null, SwiperSlide: () => null }))
jest.mock('swiper/modules', () => ({ Navigation: {}, Pagination: {}, A11y: {} }))
// Imagen binaria arrastrada por el barrel de organisms (sin moduleNameMapper para imágenes).
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')
jest.mock('./components/ProductsView', () => ({
  ProductsView: ({ onShowCommitments }: { onShowCommitments?: (pId: string, pName: string) => void }) => (
    onShowCommitments != null
      ? <button type='button' onClick={() => { onShowCommitments('p-1', 'Combo') }}>ver en pedidos</button>
      : <span>sin localizador</span>
  )
}))
interface LocatorDoubleProps {
  show: boolean
  onHide: () => void
  productName?: string
  locator?: unknown
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  tableHref?: (tableId: string) => string
  onOpenPending?: (orderId: string) => void
}
// El doble expone todas las props que GenerateSales cablea, para que borrar una haga fallar un test.
jest.mock('../../organisms/CommitmentsLocator', () => ({
  CommitmentsLocator: ({ show, onHide, productName, locator, loading, error, onRetry, tableHref, onOpenPending }: LocatorDoubleProps) => (
    show
      ? (
        <div role='dialog' aria-label={productName} data-locator={JSON.stringify(locator)} data-loading={String(loading)} data-error={String(error)}>
          <span data-testid='table-href'>{tableHref?.('t-1') ?? 'sin tableHref'}</span>
          <button type='button' onClick={onHide}>cerrar</button>
          {onRetry != null && <button type='button' onClick={onRetry}>reintentar</button>}
          {onOpenPending != null && <button type='button' onClick={() => onOpenPending('order-1')}>abrir pendientes</button>}
        </div>
        )
      : null
  )
}))
jest.mock('../../organisms/PendingOrdersManager/PendingOrdersManager', () => ({
  PendingOrdersManager: ({ show, initialOrderId }: { show: boolean, initialOrderId?: string }) => (show ? <div role='region' aria-label='Pedidos pendientes' data-order-id={initialOrderId} /> : null)
}))

const renderSales = (props: Record<string, unknown> = {}): ReturnType<typeof render> =>
  render(<GenerateSales {...({ show: true, openAside: false, isLoading: false, productsFood: [], ...props } as unknown as React.ComponentProps<typeof GenerateSales>)} />)

describe('GenerateSales: localizador "N en pedidos"', () => {
  afterEach(cleanup)

  it('sin onLocateCommitments no pasa onShowCommitments a las tarjetas', () => {
    renderSales()
    expect(screen.getByText('sin localizador')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'ver en pedidos' })).toBeNull()
  })

  it('abre con onLocateCommitments(pId) y cierra con onLocateCommitments(null)', () => {
    const onLocateCommitments = jest.fn()
    renderSales({ onLocateCommitments })
    expect(screen.queryByRole('dialog', { name: 'Combo' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'ver en pedidos' }))
    expect(onLocateCommitments).toHaveBeenLastCalledWith('p-1')
    expect(screen.getByRole('dialog', { name: 'Combo' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'cerrar' }))
    expect(onLocateCommitments).toHaveBeenLastCalledWith(null)
    expect(onLocateCommitments).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('dialog', { name: 'Combo' })).toBeNull()
  })

  it('pasa locator, loading, error, onRetry y tableHref al localizador', () => {
    const onRetry = jest.fn()
    const locator = { pId: 'p-1', entries: [] }
    renderSales({
      onLocateCommitments: jest.fn(),
      commitmentsLocator: { locator, loading: true, error: 'falló', onRetry },
      tableHref: (id: string) => `/tables?table=${id}`
    })
    fireEvent.click(screen.getByRole('button', { name: 'ver en pedidos' }))
    const dialog = screen.getByRole('dialog', { name: 'Combo' })
    expect(dialog.getAttribute('data-locator')).toBe(JSON.stringify(locator))
    expect(dialog.getAttribute('data-loading')).toBe('true')
    expect(dialog.getAttribute('data-error')).toBe('falló')
    expect(screen.getByTestId('table-href').textContent).toBe('/tables?table=t-1')
    fireEvent.click(screen.getByRole('button', { name: 'reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('"Abrir pendientes" cierra el localizador (onLocateCommitments(null)) y abre PendingOrdersManager', () => {
    const onLocateCommitments = jest.fn()
    renderSales({ onLocateCommitments })
    expect(screen.queryByRole('region', { name: 'Pedidos pendientes' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'ver en pedidos' }))
    fireEvent.click(screen.getByRole('button', { name: 'abrir pendientes' }))
    expect(onLocateCommitments).toHaveBeenLastCalledWith(null)
    expect(screen.queryByRole('dialog', { name: 'Combo' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Pedidos pendientes' }).getAttribute('data-order-id')).toBe('order-1')
  })
})
