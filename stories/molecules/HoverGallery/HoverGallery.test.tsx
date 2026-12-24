import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { CatalogImagesProvider, HoverGallery, useHoverGallery } from './index'
import { orderImages } from './useHoverGallery'

const COVER = '/api/images/a.png'

const mockLayout = (): void => {
  jest.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return Array.from(this.parentElement?.children ?? []).indexOf(this) * 100
  })
  jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100)
  jest.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) { return this.children.length * 100 })
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
    configurable: true,
    value: function (this: HTMLElement, options: ScrollToOptions) { this.scrollLeft = options.left ?? 0 }
  })
}

const Card: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const gallery = useHoverGallery({ entityType: 'PRODUCT', entityId: 'p1', cover: COVER })
  return (
    <div data-testid='card' onClick={onClick} {...gallery.hostProps}>
      <HoverGallery alt='Pan' gallery={gallery}><img alt='Pan' src={COVER} /></HoverGallery>
    </div>
  )
}

const setup = (loader: jest.Mock | null): { card: HTMLElement, onClick: jest.Mock } => {
  const onClick = jest.fn()
  render(<CatalogImagesProvider loader={loader}><Card onClick={onClick} /></CatalogImagesProvider>)
  return { card: screen.getByTestId('card'), onClick }
}

const hover = async (card: HTMLElement): Promise<void> => {
  fireEvent.pointerEnter(card)
  await act(async () => { await jest.advanceTimersByTimeAsync(200) })
}

beforeEach(() => { jest.useFakeTimers(); mockLayout() })
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo
})

describe('orderImages', () => {
  it('pone primero la portada visible, sin repetir y comparando URL codificadas', () => {
    expect(orderImages(['/x/b.png', '/x/a%20b.png', '/x/b.png'], '/x/a b.png')).toEqual(['/x/a%20b.png', '/x/b.png'])
    expect(orderImages(['/x/b.png', '/x/c.png'], '/x/otra.png')).toEqual(['/x/b.png', '/x/c.png'])
  })
})

describe('HoverGallery', () => {
  it('pide las imágenes al acercarse, las muestra y conserva la última vista al salir', async () => {
    const loader = jest.fn(async () => ['/api/images/b.png', COVER, '/api/images/c.png'])
    const { card } = setup(loader)
    expect(loader).not.toHaveBeenCalled()
    await hover(card)
    expect(loader).toHaveBeenCalledWith('PRODUCT', 'p1')
    expect(screen.getAllByRole('group').map(slide => slide.querySelector('img')?.getAttribute('src')))
      .toEqual([COVER, '/api/images/b.png', '/api/images/c.png'])
    const viewport = screen.getAllByRole('group')[0].parentElement
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(viewport?.scrollLeft).toBe(100)
    fireEvent.pointerLeave(card)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getAllByRole('group')[0].parentElement).toBe(viewport)
    expect(viewport?.scrollLeft).toBe(100)
    await hover(card)
    expect(viewport?.scrollLeft).toBe(100)
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeTruthy()
  })

  it('pasar de largo no hace peticiones', async () => {
    const loader = jest.fn(async () => [COVER])
    const { card } = setup(loader)
    fireEvent.pointerEnter(card)
    act(() => { jest.advanceTimersByTime(80) })
    fireEvent.pointerLeave(card)
    await act(async () => { await jest.advanceTimersByTimeAsync(500) })
    expect(loader).not.toHaveBeenCalled()
  })

  it.each([
    ['una sola imagen', jest.fn(async () => [COVER])],
    ['un error de carga', jest.fn(async () => { throw new Error('red') })],
    ['ningún proveedor', null]
  ])('con %s queda la portada sin controles', async (_, loader) => {
    const { card } = setup(loader)
    await hover(card)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img', { name: 'Pan' })).toBeTruthy()
  })

  it('flechas y puntos no activan la tarjeta, tampoco en el extremo; la imagen sí', async () => {
    const { card, onClick } = setup(jest.fn(async () => [COVER, '/api/images/b.png']))
    await hover(card)
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Anterior', hidden: true }))
    fireEvent.click(screen.getByRole('button', { name: 'Ir a la posición 2' }))
    expect(onClick).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('img', { name: 'Pan, imagen 1' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('descarta la imagen que no carga', async () => {
    const { card } = setup(jest.fn(async () => [COVER, '/api/images/b.png', '/api/images/rota.png']))
    await hover(card)
    fireEvent.error(screen.getByRole('img', { name: 'Pan, imagen 3' }))
    expect(screen.getAllByRole('group')).toHaveLength(2)
  })
})
