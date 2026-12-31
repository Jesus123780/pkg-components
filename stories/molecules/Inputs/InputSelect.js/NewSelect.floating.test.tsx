import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { NewSelect } from './NewSelect'

const options = [
  { value: 'a', label: 'Solo catálogo' },
  { value: 'b', label: 'Inventario inicial' }
]

/** El elemento, o un fallo claro si no existe. */
const must = <T,>(value: T | null): T => {
  if (value === null) throw new Error('No existe el elemento')
  return value
}

const setup = (floatingList: boolean, onValueChange = jest.fn()): ReturnType<typeof render> & { onValueChange: jest.Mock } => {
  const view = render(
    <NewSelect
      ariaLabel='Forma de entrada'
      autoSelectDefault={false}
      floatingList={floatingList}
      getOptionLabel={option => option.label}
      getOptionValue={option => option.value}
      name='entry'
      options={options}
      value='a'
      onValueChange={onValueChange}
    />
  )
  const input = must(view.container.querySelector('input'))
  fireEvent.focus(input)
  fireEvent.click(input)
  return { ...view, onValueChange }
}

describe('NewSelect floatingList', () => {
  beforeAll(() => { Element.prototype.scrollIntoView = jest.fn() })

  it('sin floatingList la lista queda dentro del campo', () => {
    const { container } = setup(false)
    expect(container.contains(screen.getByText('Inventario inicial'))).toBe(true)
  })

  it('con floatingList la lista sale a <body> con posición fija y no altera el alto del campo', () => {
    const { container } = setup(true)
    const option = screen.getByText('Inventario inicial')
    expect(container.contains(option)).toBe(false)
    const list = must(option.closest<HTMLElement>('[data-floating]'))
    expect(list.parentElement).toBe(document.body)
    expect(list.style.position).toBe('fixed')
  })

  it('ancla una lista larga justo encima del campo aunque tenga scroll interno', () => {
    jest.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(700)
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(40, 560, 220, 40))
    try {
      setup(true)
      const list = must(screen.getByText('Inventario inicial').closest<HTMLElement>('[data-floating]'))
      expect(parseFloat(list.style.maxHeight)).toBe(320)
      expect(parseFloat(list.style.top) + parseFloat(list.style.maxHeight)).toBe(554)
    } finally {
      jest.restoreAllMocks()
    }
  })

  it('elegir una opción de la lista flotante cambia el valor y la cierra', () => {
    const { onValueChange } = setup(true)
    const option = screen.getByText('Inventario inicial')
    fireEvent.mouseDown(option)
    fireEvent.click(option)
    expect(onValueChange).toHaveBeenCalled()
    expect(onValueChange.mock.calls[0][0]).toBe('b')
    expect(document.querySelector('[data-floating]')).toBeNull()
  })

  describe('con teclado táctil (visualViewport)', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'visualViewport')
    const viewport = Object.assign(new EventTarget(), { height: 768, offsetTop: 0 })

    beforeEach(() => {
      viewport.height = 768
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport })
      jest.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(200)
      jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 400, 200, 40))
    })
    afterEach(() => {
      jest.restoreAllMocks()
      if (original === undefined) Reflect.deleteProperty(window, 'visualViewport')
      else Object.defineProperty(window, 'visualViewport', original)
    })

    const listTop = (): number =>
      parseFloat(must(screen.getByText('Inventario inicial').closest<HTMLElement>('[data-floating]')).style.top)

    it('abre hacia arriba si el teclado tapa el espacio de abajo, aunque innerHeight no cambie', () => {
      viewport.height = 508
      setup(true)
      expect(window.innerHeight).toBe(768)
      expect(listTop()).toBeLessThan(400)
    })

    it('se recoloca cuando el teclado aparece con la lista abierta', () => {
      setup(true)
      expect(listTop()).toBeGreaterThanOrEqual(440)
      viewport.height = 508
      fireEvent(viewport as unknown as Window, new Event('resize'))
      expect(listTop()).toBeLessThan(400)
    })

    it('al desmontar deja de escuchar el visualViewport', () => {
      const add = jest.spyOn(viewport, 'addEventListener')
      const remove = jest.spyOn(viewport, 'removeEventListener')
      const { unmount } = setup(true)
      const added = add.mock.calls.filter(([type]) => type === 'resize')
      expect(added.length).toBeGreaterThan(0)
      unmount()
      expect(remove.mock.calls.filter(([type]) => type === 'resize')).toEqual(added)
    })
  })
})
