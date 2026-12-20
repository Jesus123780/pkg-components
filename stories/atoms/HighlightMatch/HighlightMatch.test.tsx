import { render } from '@testing-library/react'
import React from 'react'

import { HighlightMatch, matchRanges } from './index'

describe('HighlightMatch', () => {
  it('encuentra coincidencias sin distinguir mayúsculas ni tildes, sobre el texto original', () => {
    expect(matchRanges('Panadería Árbol', 'arbol')).toEqual([[10, 15]])
    expect(matchRanges('PANADERIA', 'ería')).toEqual([[5, 9]])
    expect(matchRanges('Distribuidora Andina', 'zz')).toEqual([])
    expect(matchRanges('Texto', '   ')).toEqual([])
  })

  it('la ñ no coincide con la n', () => {
    expect(matchRanges('Piña', 'pina')).toEqual([])
    expect(matchRanges('Piña', 'ña')).toEqual([[2, 4]])
  })

  it('marca todas las apariciones y conserva el texto completo', () => {
    const { container } = render(<HighlightMatch text='Ana y Ana' query='ana' />)
    expect(Array.from(container.querySelectorAll('mark')).map(mark => mark.textContent)).toEqual(['Ana', 'Ana'])
    expect(container.textContent).toBe('Ana y Ana')
  })

  it('documento: coincide dentro de números', () => {
    const { container } = render(<HighlightMatch text='NIT 900123456-1' query='1234' />)
    expect(container.querySelector('mark')?.textContent).toBe('1234')
  })
})
