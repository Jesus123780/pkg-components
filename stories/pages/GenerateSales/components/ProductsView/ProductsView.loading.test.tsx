import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { LAYOUT_TYPES } from '../../constants'
import { ProductsView } from './index'

// swiper se publica como ESM y jest no lo transforma; la imagen binaria llega por el barrel de organisms.
jest.mock('swiper', () => ({ __esModule: true, default: { use: () => undefined } }))
jest.mock('swiper/react', () => ({ Swiper: () => null, SwiperSlide: () => null }))
jest.mock('swiper/modules', () => ({ Navigation: {}, Pagination: {}, A11y: {} }))
jest.mock('../../../../../assets/images/sales.webp', () => 'sales.webp')

const renderView = (props: Partial<React.ComponentProps<typeof ProductsView>> = {}): ReturnType<typeof render> =>
  render(
    <ProductsView
      layout={LAYOUT_TYPES.COLUMN}
      productsFood={[]}
      dispatch={() => undefined}
      handleDecrement={() => undefined}
      handleAddProduct={() => undefined}
      sendNotification={() => undefined}
      handleComment={() => undefined}
      handleRedirectCreateProduct={() => undefined}
      {...props}
    />
  )

describe('ProductsView: carga del catálogo', () => {
  afterEach(cleanup)

  it('mientras carga muestra tarjetas de carga y no el estado vacío', () => {
    renderView({ loading: true })
    expect(screen.getByRole('status').textContent).toContain('Cargando productos')
    expect(screen.queryByText('No hay datos disponibles')).toBeNull()
  })

  it('al cambiar de página reemplaza los productos anteriores por las tarjetas de carga', () => {
    renderView({ loading: true, productsFood: [{ pId: 'p-1', pName: 'Arroz Diana', ProPrice: 1000 }] as never })
    expect(screen.getByRole('status')).toBeTruthy()
    expect(screen.queryByText('Arroz Diana')).toBeNull()
  })

  it('en vista de tabla también muestra el marcador de carga', () => {
    renderView({ loading: true, layout: LAYOUT_TYPES.LIST })
    expect(screen.getByRole('status').textContent).toContain('Cargando productos')
  })

  it('terminada la carga sin productos vuelve el estado vacío', () => {
    renderView({ loading: false })
    expect(screen.queryByRole('status', { name: /Cargando/ })).toBeNull()
    expect(screen.getByText('No hay datos disponibles')).toBeTruthy()
  })
})

describe('ProductsView: flechas para cambiar cantidades', () => {
  afterEach(() => { cleanup(); document.body.innerHTML = '' })

  it('↑ suma al producto seleccionado, pero no con un diálogo encima', () => {
    const handleAddProduct = jest.fn()
    renderView({ handleAddProduct, productsFood: [{ pId: 'p-1', pName: 'Arroz Diana', ProPrice: 1000, existsInSale: true, ProQuantity: 1 }] as never })
    fireEvent.click(screen.getByText('Arroz Diana'))
    handleAddProduct.mockClear()
    fireEvent.keyDown(document.body, { key: 'ArrowUp' })
    expect(handleAddProduct).toHaveBeenCalledTimes(1)
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    dialog.innerHTML = '<button>Opción</button>'
    document.body.append(dialog)
    dialog.querySelector('button')?.focus()
    fireEvent.keyDown(dialog.querySelector('button') as HTMLElement, { key: 'ArrowUp' })
    expect(handleAddProduct).toHaveBeenCalledTimes(1)
  })
})
