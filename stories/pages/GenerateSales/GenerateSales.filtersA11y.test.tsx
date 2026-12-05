import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { GenerateSales } from './index'

// swiper se publica como ESM y jest no lo transforma.
jest.mock('swiper', () => ({ __esModule: true, default: { use: () => undefined } }))
jest.mock('swiper/react', () => ({ Swiper: () => null, SwiperSlide: () => null }))
jest.mock('swiper/modules', () => ({ Navigation: {}, Pagination: {}, A11y: {} }))
// Imagen binaria arrastrada por el barrel de organisms (sin moduleNameMapper para imágenes).
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')
jest.mock('./components/ProductsView', () => ({ ProductsView: () => null }))
// Doble de Query: aplica una selección de 3 filtros (2 + 1) por onSelectionChange.
jest.mock('./components/querys', () => ({
  ...jest.requireActual('./components/querys'),
  Query: ({ onSelectionChange }: { onSelectionChange: (next: Record<string, Set<string>>) => void }) => (
    <button
      type='button'
      onClick={() => { onSelectionChange({ cat: new Set(['a', 'b']), brand: new Set(['x']) }) }}
    >
      aplicar tres filtros
    </button>
  )
}))

const renderSales = (): ReturnType<typeof render> =>
  render(<GenerateSales {...({ show: true, openAside: false, isLoading: false, productsFood: [] } as unknown as React.ComponentProps<typeof GenerateSales>)} />)

const applyThreeFilters = (): void => {
  fireEvent.click(screen.getByRole('button', { name: /^Abrir filtros avanzados/ }))
  fireEvent.click(screen.getByRole('button', { name: 'aplicar tres filtros' }))
}

describe('GenerateSales: botón Filtros anuncia el conteo de filtros activos', () => {
  afterEach(cleanup)

  it('sin filtros activos el nombre accesible no lleva conteo', () => {
    renderSales()
    expect(screen.getByRole('button', { name: 'Abrir filtros avanzados' })).toBeTruthy()
  })

  it('con filtros activos el botón del panel incluye el conteo en aria-label', () => {
    renderSales()
    applyThreeFilters()
    expect(screen.getByRole('button', { name: 'Abrir filtros avanzados (3 activos)' })).toBeTruthy()
  })

  it('con el panel colapsado el botón del encabezado incluye el conteo en aria-label', () => {
    renderSales()
    applyThreeFilters()
    fireEvent.click(screen.getByRole('button', { name: /^Reducir controles del catálogo/ }))
    const buttons = screen.getAllByRole('button', { name: 'Abrir filtros avanzados (3 activos)' })
    expect(buttons.some((button) => button.closest('[class*="headerCompact"]') != null)).toBe(true)
  })
})
