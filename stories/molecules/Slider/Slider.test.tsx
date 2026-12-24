import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Carousel } from './index'
import { nearestSnap, releaseSnap, resolveLayout, snapPoints } from './helpers'

const SLIDE = 100
const GAP = 10

/** jsdom no maqueta: se simulan diapositivas de 100px con separación de 10px en una vista de 250px. */
const mockLayout = (viewWidth = 250): void => {
  jest.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return Array.from(this.parentElement?.children ?? []).indexOf(this) * (SLIDE + GAP)
  })
  jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(viewWidth)
  jest.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    return this.children.length * (SLIDE + GAP) - GAP
  })
}

const pointer = (element: Element, type: string, clientX: number, extra: Record<string, unknown> = {}): void => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0, buttons: type === 'pointerup' ? 0 : 1 })
  Object.entries({ pointerId: 1, pointerType: 'mouse', ...extra }).forEach(([key, value]) => {
    Object.defineProperty(event, key, { value })
  })
  fireEvent(element, event)
}

const setup = (): { viewport: HTMLElement, onClick: jest.Mock, scrollTo: jest.Mock } => {
  const onClick = jest.fn()
  const scrollTo = jest.fn(function (this: HTMLElement, options: ScrollToOptions) { this.scrollLeft = options.left ?? 0 })
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: scrollTo })
  render(
    <Carousel>
      {['A', 'B', 'C', 'D', 'E'].map(name => <button key={name} onClick={onClick}>{name}</button>)}
    </Carousel>
  )
  const viewport = screen.getAllByRole('group')[0].parentElement
  if (viewport === null) throw new Error('El carrusel no se dibujó')
  return { viewport, onClick, scrollTo }
}

beforeEach(() => { jest.useFakeTimers() })
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo
})

describe('helpers', () => {
  const base = { slidesPerView: 'auto' as const, spaceBetween: 30 }

  it('aplica el breakpoint más ancho que cumple la ventana y conserva la base por debajo', () => {
    const breakpoints = { 960: { slidesPerView: 3, spaceBetween: '16px' }, 320: { slidesPerView: 'auto', spaceBetween: 12 } }
    expect(resolveLayout(base, breakpoints, 200)).toEqual(base)
    expect(resolveLayout(base, breakpoints, 959)).toEqual({ slidesPerView: 'auto', spaceBetween: 12 })
    expect(resolveLayout(base, breakpoints, 960)).toEqual({ slidesPerView: 3, spaceBetween: 16 })
  })

  it('une las paradas que caen después del final', () => {
    expect(snapPoints([0, 110, 220, 330, 440], 290)).toEqual([0, 110, 220, 290])
    expect(snapPoints([0, 110], 0)).toEqual([0])
  })

  it('resuelve la parada al soltar según velocidad y dirección', () => {
    const points = [0, 110, 220, 290]
    expect(nearestSnap(points, 60)).toBe(1)
    expect(releaseSnap(points, 20, 20, 100)).toBe(1)
    expect(releaseSnap(points, 20, 20, 800)).toBe(0)
    expect(releaseSnap(points, 200, -20, 100)).toBe(1)
  })
})

describe('Carousel', () => {
  it('oculta los controles cuando todo cabe', () => {
    mockLayout(1000)
    setup()
    expect(screen.queryByRole('button', { name: 'Siguiente' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Ir a la posición/ })).toBeNull()
  })

  it('avanza una parada por clic, también con clics seguidos, y deshabilita los extremos', () => {
    mockLayout()
    const { viewport, scrollTo } = setup()
    const next = screen.getByRole('button', { name: 'Siguiente' })
    expect(screen.getByRole('button', { name: 'Anterior' }).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(next)
    fireEvent.click(next)
    fireEvent.click(next)
    expect(scrollTo.mock.calls.map(([options]) => options.left)).toEqual([110, 220, 290])
    fireEvent.scroll(viewport)
    act(() => { jest.runAllTimers() })
    expect(next.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(next)
    expect(scrollTo).toHaveBeenCalledTimes(3)
  })

  it('la paginación va a la parada elegida', () => {
    mockLayout()
    const { scrollTo } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Ir a la posición 3' }))
    expect(scrollTo.mock.calls[0][0].left).toBe(220)
  })

  it('arrastrar con el mouse desplaza y no dispara el clic de la diapositiva', () => {
    mockLayout()
    const { viewport, onClick } = setup()
    const slide = screen.getByRole('button', { name: 'B' })
    pointer(slide, 'pointerdown', 200)
    pointer(slide, 'pointermove', 120)
    expect(viewport.scrollLeft).toBe(80)
    pointer(slide, 'pointerup', 120)
    fireEvent.click(slide)
    expect(onClick).not.toHaveBeenCalled()
    expect(viewport.scrollLeft).toBe(110)
    act(() => { jest.runAllTimers() })
    fireEvent.click(slide)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('un clic con temblor menor al umbral sigue siendo clic', () => {
    mockLayout()
    const { viewport, onClick } = setup()
    const slide = screen.getByRole('button', { name: 'A' })
    pointer(slide, 'pointerdown', 100)
    pointer(slide, 'pointermove', 97)
    pointer(slide, 'pointerup', 97)
    fireEvent.click(slide)
    expect(viewport.scrollLeft).toBe(0)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('el táctil queda en manos del scroll nativo', () => {
    mockLayout()
    const { viewport } = setup()
    pointer(viewport, 'pointerdown', 200, { pointerType: 'touch' })
    pointer(viewport, 'pointermove', 100, { pointerType: 'touch' })
    expect(viewport.scrollLeft).toBe(0)
  })
})
