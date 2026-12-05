import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { GenerateSales } from './index'

// swiper se publica como ESM y jest no lo transforma.
jest.mock('swiper', () => ({ __esModule: true, default: { use: () => undefined } }))
jest.mock('swiper/react', () => ({ Swiper: () => null, SwiperSlide: () => null }))
jest.mock('swiper/modules', () => ({ Navigation: {}, Pagination: {}, A11y: {} }))
// Imagen binaria arrastrada por el barrel de organisms (sin moduleNameMapper para imágenes).
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')
jest.mock('./components/ProductsView', () => ({ ProductsView: () => null }))

const DEBOUNCE_MS = 350

const renderSales = (handleChangeFilter: jest.Mock): ReturnType<typeof render> =>
  render(<GenerateSales {...({ show: true, openAside: false, isLoading: false, productsFood: [], handleChangeFilter } as unknown as React.ComponentProps<typeof GenerateSales>)} />)

const searchInput = (): HTMLInputElement =>
  screen.getByPlaceholderText<HTMLInputElement>('Buscar producto por nombre o código')

describe('GenerateSales: búsqueda con debounce', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => {
    cleanup()
    jest.useRealTimers()
  })

  it('el texto se ve al instante, pero el filtro se envía una sola vez al dejar de escribir', () => {
    const handleChangeFilter = jest.fn()
    renderSales(handleChangeFilter)

    fireEvent.change(searchInput(), { target: { value: 'ban' } })
    fireEvent.change(searchInput(), { target: { value: 'band' } })
    fireEvent.change(searchInput(), { target: { value: 'bande' } })

    expect(searchInput().value).toBe('bande')
    expect(handleChangeFilter).not.toHaveBeenCalled()

    act(() => { jest.advanceTimersByTime(DEBOUNCE_MS - 1) })
    expect(handleChangeFilter).not.toHaveBeenCalled()

    act(() => { jest.advanceTimersByTime(1) })
    expect(handleChangeFilter).toHaveBeenCalledTimes(1)
    expect(handleChangeFilter).toHaveBeenCalledWith('bande')
  })

  it('Enter envía la búsqueda de inmediato y cancela el envío pendiente', () => {
    const handleChangeFilter = jest.fn()
    renderSales(handleChangeFilter)

    fireEvent.change(searchInput(), { target: { value: 'bandeja' } })
    const form = searchInput().closest('form')
    if (form === null) throw new Error('El buscador no está dentro de un formulario')
    fireEvent.submit(form)

    expect(handleChangeFilter).toHaveBeenCalledTimes(1)
    expect(handleChangeFilter).toHaveBeenCalledWith('bandeja')

    act(() => { jest.advanceTimersByTime(DEBOUNCE_MS) })
    expect(handleChangeFilter).toHaveBeenCalledTimes(1)
  })

  it('al desmontar no se envía una búsqueda pendiente', () => {
    const handleChangeFilter = jest.fn()
    const { unmount } = renderSales(handleChangeFilter)

    fireEvent.change(searchInput(), { target: { value: 'pan' } })
    unmount()
    act(() => { jest.advanceTimersByTime(DEBOUNCE_MS) })

    expect(handleChangeFilter).not.toHaveBeenCalled()
  })
})
