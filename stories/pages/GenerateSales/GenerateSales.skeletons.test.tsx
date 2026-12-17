import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'

import { GenerateSales } from './index'
import { HeaderInfo } from './HeaderInfo'
import { SalesShellSkeleton } from './components/skeletons'

jest.mock('swiper', () => ({ __esModule: true, default: { use: () => undefined } }))
jest.mock('swiper/react', () => ({ Swiper: () => null, SwiperSlide: () => null }))
jest.mock('swiper/modules', () => ({ Navigation: {}, Pagination: {}, A11y: {} }))
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')
jest.mock('./components/ProductsView', () => ({ ProductsView: () => null }))

type Props = React.ComponentProps<typeof GenerateSales>
const mount = (props: Partial<Record<string, unknown>> = {}): void => {
  render(<GenerateSales {...({ show: true, openAside: false, isLoading: false, productsFood: [], handleChangeFilter: jest.fn(), data: { PRODUCT: [] }, ...props } as unknown as Props)} />)
}
const statuses = (): string[] => screen.queryAllByRole('status').map(node => node.textContent ?? '')

describe('Marcadores de carga del punto de venta', () => {
  afterEach(cleanup)

  it('el POS completo se anuncia una sola vez mientras abre', () => {
    render(<SalesShellSkeleton />)
    const busy = screen.getAllByRole('status')
    expect(busy).toHaveLength(1)
    expect(busy[0].textContent).toContain('Abriendo el punto de venta')
  })

  it('pestañas de categoría de relleno solo en la primera carga', () => {
    mount({ propsSliderCategory: { data: [], loading: true, handleChangeCheck: jest.fn(), breakpoints: {} } })
    expect(statuses().some(text => text.includes('Cargando categorías'))).toBe(true)
    cleanup()
    mount({ propsSliderCategory: { data: [{ carProId: 'c1', pName: 'Bebidas' }], loading: true, handleChangeCheck: jest.fn(), breakpoints: {} } })
    expect(statuses().some(text => text.includes('Cargando categorías'))).toBe(false)
  })

  it('el encabezado del carrito no dice "Sin cliente" ni "Elegir método de pago" mientras cargan', () => {
    render(<HeaderInfo client={{ clientName: '', ccClient: '', ClientAddress: '', clientNumber: '' }} totalProductPrice='0' payId='Sin seleccionar' handleOpenAside={() => undefined} clientLoading paymentLoading />)
    expect(screen.queryByText('Sin cliente')).toBeNull()
    expect(screen.queryByText('Elegir método de pago')).toBeNull()
    expect(statuses().join(' ')).toContain('Cargando cliente')
    expect(statuses().join(' ')).toContain('Cargando medio de pago…')
    const chip = screen.getByLabelText(/Método de pago: cargando/)
    expect(chip.outerHTML).not.toContain('header-info__pay-chip--missing')
  })

  it('con medios de pago ya cargados un refresco no cambia el medio elegido por el marcador', () => {
    mount({ paymentMethodsLoading: true, data: { PRODUCT: [], payId: 'm1' }, paymentMethods: [{ id: 'm1', name: 'Efectivo' }] })
    expect(statuses().join(' ')).not.toContain('Cargando medio de pago')
    expect(screen.getAllByLabelText(/Método de pago: Efectivo/).length).toBeGreaterThan(0)
    cleanup()
    mount({ paymentMethodsLoading: true, data: { PRODUCT: [], payId: 'm1' }, paymentMethods: [] })
    expect(statuses().join(' ')).toContain('Cargando medio de pago')
  })

  it('el carrito y el buscador se pintan mientras carga la distribución guardada', () => {
    mount({ dividerPositionLoading: true })
    expect(screen.getByRole('region', { name: 'Carrito de ventas' })).toBeTruthy()
    expect(screen.getAllByPlaceholderText(/Buscar producto/).length).toBeGreaterThan(0)
  })

  it('el eco de la distribución guardada tras arrastrar no remonta el carrito', () => {
    const base = { show: true, openAside: false, isLoading: false, productsFood: [], handleChangeFilter: jest.fn(), data: { PRODUCT: [] } }
    const { rerender } = render(<GenerateSales {...({ ...base, dividerPositionLoading: true } as unknown as Props)} />)
    rerender(<GenerateSales {...({ ...base, dividerPositionLoading: false, dividerPosition: { __0: 60, __1: 40 } } as unknown as Props)} />)
    const settled = screen.getByRole('region', { name: 'Carrito de ventas' })
    rerender(<GenerateSales {...({ ...base, dividerPositionLoading: false, dividerPosition: { __0: 55, __1: 45 } } as unknown as Props)} />)
    expect(screen.getByRole('region', { name: 'Carrito de ventas' })).toBe(settled)
  })
  it('al reconsultar la caja el encabezado conserva el medio de pago ya resuelto (sin parpadeo)', () => {
    const base = { show: true, openAside: false, isLoading: false, productsFood: [], handleChangeFilter: jest.fn(), data: { PRODUCT: [], payId: 'm1' } }
    const { rerender } = render(<GenerateSales {...({ ...base, paymentMethods: [{ id: 'm1', name: 'Efectivo' }] } as unknown as Props)} />)
    rerender(<GenerateSales {...({ ...base, paymentMethods: [], paymentMethodsLoading: true } as unknown as Props)} />)
    expect(screen.getByRole('button', { name: /Método de pago: Efectivo/ })).toBeTruthy()
    expect(document.body.textContent).not.toContain('Cargando medio de pago')
    // Terminada la consulta sin ese medio, ya no se muestra el nombre recordado.
    rerender(<GenerateSales {...({ ...base, paymentMethods: [], paymentMethodsLoading: false } as unknown as Props)} />)
    expect(screen.queryByRole('button', { name: /Método de pago: Efectivo/ })).toBeNull()
  })
})
