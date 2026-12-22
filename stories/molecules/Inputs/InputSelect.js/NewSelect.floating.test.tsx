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

  it('elegir una opción de la lista flotante cambia el valor y la cierra', () => {
    const { onValueChange } = setup(true)
    const option = screen.getByText('Inventario inicial')
    fireEvent.mouseDown(option)
    fireEvent.click(option)
    expect(onValueChange).toHaveBeenCalled()
    expect(onValueChange.mock.calls[0][0]).toBe('b')
    expect(document.querySelector('[data-floating]')).toBeNull()
  })
})
