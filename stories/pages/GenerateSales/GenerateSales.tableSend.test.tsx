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
  PendingOrdersManager: ({ show }: { show: boolean }) => (show ? <div role='region' aria-label='Pedidos pendientes' /> : null)
}))

const renderSales = (props: Record<string, unknown> = {}): ReturnType<typeof render> =>
  render(<GenerateSales {...({ show: true, openAside: false, isLoading: false, productsFood: [], ...props } as unknown as React.ComponentProps<typeof GenerateSales>)} />)

describe('GenerateSales: enviar a una mesa', () => {
  afterEach(cleanup)

  it('venta normal: "Enviar a mesa" solo aparece con onSendToTable y lo invoca', () => {
    const onSendToTable = jest.fn()
    const { unmount } = renderSales()
    expect(screen.queryByText('Enviar a mesa')).toBeNull()
    unmount()
    renderSales({ onSendToTable })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar estos productos a la cuenta de una mesa' }))
    expect(onSendToTable).toHaveBeenCalledTimes(1)
  })

  it('modo pedido: "Cambiar mesa" y "Salir"; se bloquean mientras se envía', () => {
    const onChangeTable = jest.fn()
    const onExit = jest.fn()
    const { rerender } = renderSales({ tableMode: { kind: 'order', tableName: 'Mesa 3', onChangeTable, onExit, onSendOrder: jest.fn() } })
    expect(screen.getByText('Pedido para Mesa 3')).toBeTruthy()
    expect(screen.queryByText('Enviar a mesa')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar mesa' }))
    expect(onChangeTable).toHaveBeenCalledTimes(1)
    rerender(<GenerateSales {...({ show: true, openAside: false, isLoading: false, productsFood: [], tableMode: { kind: 'order', tableName: 'Mesa 3', sending: true, onChangeTable, onExit } } as unknown as React.ComponentProps<typeof GenerateSales>)} />)
    expect(screen.getByRole('button', { name: 'Cambiar mesa' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Salir' })).toBeDisabled()
  })

  it('modo cobro: no ofrece cambiar de mesa', () => {
    renderSales({ tableMode: { kind: 'charge', tableName: 'Mesa 3', onChangeTable: jest.fn(), onExit: jest.fn() } })
    expect(screen.queryByRole('button', { name: 'Cambiar mesa' })).toBeNull()
  })
})
