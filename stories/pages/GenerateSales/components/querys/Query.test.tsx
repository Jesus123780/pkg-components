import React, { useState } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Query } from './index'
import type { FilterSelection } from './FilterConfigsViewer'
import { FILTER_TABS } from './mock'

const onApply = jest.fn()
const onClear = jest.fn()

// jsdom no implementa el desplazamiento que usa la lista de NewSelect.
Element.prototype.scrollIntoView = jest.fn()

const Harness = (): React.ReactElement => {
  const [selection, setSelection] = useState<FilterSelection>({})
  return (
    <Query
      sort={{ field: '', direction: 'asc' }}
      setSort={() => {}}
      fields={[]}
      dataFilter={FILTER_TABS}
      selection={selection}
      onSelectionChange={setSelection}
      onApplyFilters={onApply}
      onClearFilters={() => { setSelection({}); onClear() }}
      totalActiveFilters={Object.values(selection).reduce((total, ids) => total + ids.size, 0)}
    />
  )
}

const click = (name: string | RegExp): void => { fireEvent.click(screen.getByRole('button', { name })) }
const applied = (): Record<string, string[]> => {
  click(/^Aplicar filtros/)
  const selection: FilterSelection = onApply.mock.calls.at(-1)[0]
  return Object.fromEntries(Object.entries(selection).map(([id, ids]) => [id, Array.from(ids)]))
}
const sortSelect = (): HTMLInputElement => screen.getByRole('combobox', { name: /Ordenar por/ })
const chooseSort = (name: string): void => {
  fireEvent.focus(sortSelect())
  fireEvent.click(sortSelect())
  const option = screen.getByRole('option', { name })
  fireEvent.mouseDown(option)
  fireEvent.click(option)
}

describe('Query: filtros de productos', () => {
  beforeEach(() => { onApply.mockClear(); onClear.mockClear(); render(<Harness />) })
  afterEach(cleanup)

  it('no muestra los valores técnicos, ni como texto ni como ayuda emergente', () => {
    expect(document.body.innerHTML).not.toMatch(/0:10000|10000:30000|30000:50000|50000:/)
  })

  it('el orden conserva las seis opciones y entrega el mismo identificador', () => {
    fireEvent.focus(sortSelect())
    fireEvent.click(sortSelect())
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(
      FILTER_TABS[0].filterGroups[0].values.map(value => value.description))
    chooseSort('Precio: mayor a menor')
    expect(sortSelect().value).toBe('Precio: mayor a menor')
    expect(applied()).toEqual({ SORTING: ['ProPrice:DESC'] })
  })

  it('elegir otra vez el mismo orden no lo quita', () => {
    chooseSort('Nombre (A-Z)')
    chooseSort('Nombre (A-Z)')
    expect(applied()).toEqual({ SORTING: ['pName:ASC'] })
  })

  it('la X del selector quita el orden', () => {
    chooseSort('Más recientes')
    click('Limpiar selección')
    expect(sortSelect().value).toBe('')
    expect(applied()).toEqual({ SORTING: [] })
  })

  it('el precio admite una sola opción y se quita al pulsarla de nuevo', () => {
    click('Hasta $10.000')
    click('Más de $50.000')
    expect(applied()).toEqual({ PRICE_RANGE: ['P_50000_PLUS'] })
    click('Más de $50.000')
    expect(applied()).toEqual({ PRICE_RANGE: [] })
  })

  it('contraer una sección resume la selección y no la pierde', () => {
    click('$10.000 - $30.000')
    click(/^Rango de precio/)
    const header = screen.getByRole('button', { name: /^Rango de precio/ })
    expect(header.getAttribute('aria-expanded')).toBe('false')
    expect(header.textContent).toContain('$10.000 - $30.000')
    click(/^Rango de precio/)
    expect(screen.getByRole('button', { name: '$10.000 - $30.000' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('las categorías admiten varias y se conservan al cambiar de pestaña', () => {
    fireEvent.click(screen.getByRole('radio', { name: /Categorías/ }))
    click('Bebidas')
    click('Postres')
    fireEvent.click(screen.getByRole('radio', { name: /Básicos/ }))
    expect(applied()).toEqual({ PRODUCT_CATEGORIES: ['Bebidas', 'Postres'] })
  })

  it('Limpiar solo se activa con filtros y vacía todo', () => {
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Limpiar' }).disabled).toBe(true)
    chooseSort('Más recientes')
    click('Hasta $10.000')
    click('Limpiar')
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(sortSelect().value).toBe('')
    expect(applied()).toEqual({})
  })
})
