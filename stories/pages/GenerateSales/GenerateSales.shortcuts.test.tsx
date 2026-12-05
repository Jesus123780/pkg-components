import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { GenerateSales } from './index'

jest.mock('swiper', () => ({ __esModule: true, default: { use: () => undefined } }))
jest.mock('swiper/react', () => ({ Swiper: () => null, SwiperSlide: () => null }))
jest.mock('swiper/modules', () => ({ Navigation: {}, Pagination: {}, A11y: {} }))
jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')
jest.mock('./components/ProductsView', () => ({ ProductsView: () => null }))

type Props = React.ComponentProps<typeof GenerateSales>
const cart = { PRODUCT: [{ pId: 'p1', ProQuantity: 1 }] }

const mount = (props: Partial<Record<string, unknown>> = {}): { handleOpenAside: jest.Mock } => {
  const handleOpenAside = jest.fn()
  render(<GenerateSales {...({ show: true, keyboardShortcuts: true, openAside: false, isLoading: false, productsFood: [], handleChangeFilter: jest.fn(), data: cart, handleOpenAside, ...props } as unknown as Props)} />)
  return { handleOpenAside }
}
const searchInput = (): HTMLInputElement => screen.getByPlaceholderText<HTMLInputElement>('Buscar producto por nombre o código')
const press = (key: string, extra: KeyboardEventInit = {}): boolean => fireEvent.keyDown(window, { key, ...extra })

describe('GenerateSales: atajos de teclado', () => {
  let rects: jest.SpyInstance
  beforeEach(() => {
    // jsdom no calcula layout: se simula que el POS está visible.
    rects = jest.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList)
  })
  afterEach(() => { rects.mockRestore(); cleanup() })

  it('F2 enfoca el buscador y lo anuncia con aria-keyshortcuts', () => {
    mount()
    press('F2')
    expect(searchInput()).toHaveFocus()
    expect(searchInput()).toHaveAttribute('aria-keyshortcuts', 'F2')
  })

  it('F4 abre el cobro con productos en el carrito', () => {
    const { handleOpenAside } = mount()
    press('F4')
    expect(handleOpenAside).toHaveBeenCalledTimes(1)
  })

  it('F4 con el carrito vacío: no hace nada', () => {
    const { handleOpenAside } = mount({ data: { PRODUCT: [] } })
    press('F4')
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('F4 con el cobro abierto: no lo alterna (no lo cierra)', () => {
    const { handleOpenAside } = mount({ openAside: true })
    press('F4')
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('F4 mientras se procesa la venta: no hace nada', () => {
    const { handleOpenAside } = mount({ isSubmittingSale: true })
    press('F4')
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('F2 con el cobro abierto: no saca el foco del checkout', () => {
    mount({ openAside: true })
    press('F2')
    expect(searchInput()).not.toHaveFocus()
  })

  it('plegar y desplegar los controles: F2/F4 siguen activos y ambos buscadores anuncian F2', () => {
    const { handleOpenAside } = mount()
    fireEvent.click(screen.getByRole('button', { name: 'Reducir controles del catálogo' }))
    const header = screen.getByPlaceholderText<HTMLInputElement>('Buscar producto')
    expect(header).toHaveAttribute('aria-keyshortcuts', 'F2')
    press('F2')
    expect(header).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Ampliar controles del catálogo' }))
    expect(screen.queryByPlaceholderText('Buscar producto')).toBeNull()
    header.blur()
    press('F2')
    expect(searchInput()).toHaveFocus()
    expect(searchInput()).toHaveAttribute('aria-keyshortcuts', 'F2')
    press('F4')
    expect(handleOpenAside).toHaveBeenCalledTimes(1)
  })

  describe('con otro diálogo modal encima', () => {
    let dialog: HTMLElement
    beforeEach(() => {
      dialog = document.createElement('div')
      dialog.setAttribute('role', 'dialog')
      dialog.setAttribute('aria-modal', 'true')
      dialog.innerHTML = '<button type="button">Guardar comentario</button>'
      document.body.appendChild(dialog)
    })
    afterEach(() => { dialog.remove() })

    it('F4 no abre el cobro detrás', () => {
      const { handleOpenAside } = mount()
      press('F4')
      expect(handleOpenAside).not.toHaveBeenCalled()
    })

    it('F2 no le roba el foco', () => {
      mount()
      const button = screen.getByRole('button', { name: 'Guardar comentario' })
      button.focus()
      press('F2')
      expect(button).toHaveFocus()
    })

    it('foco dentro de un diálogo no modal (sin aria-modal): F2/F4 no actúan', () => {
      dialog.removeAttribute('aria-modal')
      const { handleOpenAside } = mount()
      const button = screen.getByRole('button', { name: 'Guardar comentario' })
      button.focus()
      press('F2')
      press('F4')
      expect(button).toHaveFocus()
      expect(handleOpenAside).not.toHaveBeenCalled()
    })

    it('un diálogo cerrado (aria-hidden) no bloquea', () => {
      dialog.setAttribute('aria-hidden', 'true')
      const { handleOpenAside } = mount()
      press('F4')
      expect(handleOpenAside).toHaveBeenCalledTimes(1)
    })
  })

  it('el diálogo modal que contiene al POS no bloquea sus propios atajos', () => {
    const { handleOpenAside } = mount()
    expect(searchInput().closest('[aria-modal="true"]')).not.toBeNull()
    press('F4')
    expect(handleOpenAside).toHaveBeenCalledTimes(1)
  })

  it('Enter (fin de lectura del escáner) nunca abre ni registra el cobro', () => {
    const { handleOpenAside } = mount()
    press('Enter')
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('tecla mantenida (repeat) no repite la acción', () => {
    const { handleOpenAside } = mount()
    press('F4', { repeat: true })
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('sin la opción activada no escucha teclas', () => {
    const { handleOpenAside } = mount({ keyboardShortcuts: false })
    press('F4')
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('oculto (otra variante visible): no actúa', () => {
    rects.mockReturnValue([] as unknown as DOMRectList)
    const { handleOpenAside } = mount()
    press('F4')
    expect(handleOpenAside).not.toHaveBeenCalled()
  })

  it('el botón Cobrar indica el atajo', () => {
    mount()
    expect(screen.getAllByTitle('Cobrar (F4)').length).toBeGreaterThan(0)
  })
})
