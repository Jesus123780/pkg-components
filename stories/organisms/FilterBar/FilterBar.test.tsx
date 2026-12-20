import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { FilterBar, FilterToggle } from './index'

it('renders the result count and hides the meta row without filters or count', () => {
  const { rerender } = render(<FilterBar search={<input aria-label='Buscar' />} />)
  expect(screen.getByRole('search')).toBeInTheDocument()
  expect(screen.queryByText(/resultado/)).toBeNull()
  rerender(<FilterBar resultCount={1} />)
  expect(screen.getByText('1 resultado')).toHaveAttribute('aria-live', 'polite')
  rerender(<FilterBar resultCount={12} />)
  expect(screen.getByText('12 resultados')).toBeInTheDocument()
})

it('shows removable chips and clears all only with two or more filters', () => {
  const removeSearch = jest.fn()
  const clearAll = jest.fn()
  const { rerender } = render(
    <FilterBar activeFilters={[{ id: 's', label: 'Búsqueda', value: 'OC 12', onRemove: removeSearch }]} onClearAll={clearAll} />
  )
  expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro Búsqueda: OC 12' }))
  expect(removeSearch).toHaveBeenCalledTimes(1)
  rerender(
    <FilterBar
      activeFilters={[
        { id: 's', label: 'Búsqueda', value: 'OC 12', onRemove: removeSearch },
        { id: 'p', label: 'Proveedor', value: 'Sur', onRemove: jest.fn() }
      ]}
      onClearAll={clearAll}
    />
  )
  fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
  expect(clearAll).toHaveBeenCalledTimes(1)
})

it('marks the region busy while loading', () => {
  render(<FilterBar ariaLabel='Filtros de recepciones' loading />)
  expect(screen.getByRole('region', { name: 'Filtros de recepciones' })).toHaveAttribute('aria-busy', 'true')
})

it('FilterToggle toggles with the compact checkbox and explains why it is disabled', () => {
  const onChange = jest.fn()
  const { rerender } = render(<FilterToggle checked={false} count={4} label='Por facturar' onChange={onChange} />)
  const box = screen.getByRole('checkbox', { name: /Por facturar/ })
  fireEvent.click(box)
  expect(onChange).toHaveBeenCalledWith(true)
  expect(screen.getByText('4')).toBeInTheDocument()
  rerender(<FilterToggle checked={false} disabled disabledReason='No aplica a revertidas' label='Por facturar' onChange={onChange} />)
  expect(screen.getByRole('checkbox', { name: /No aplica a revertidas/ })).toBeDisabled()
})
