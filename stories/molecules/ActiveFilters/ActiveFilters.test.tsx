import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ActiveFilters } from './index'

describe('ActiveFilters', () => {
  it('renders nothing without filters', () => {
    const { container } = render(<ActiveFilters items={[]} onClearAll={jest.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('removes one filter and hides "clear all" with a single removable filter', () => {
    const onRemove = jest.fn()
    render(<ActiveFilters items={[{ id: 's', label: 'Proveedor', value: 'Sur', onRemove }]} onClearAll={jest.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro Proveedor: Sur' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument()
  })

  it('clears every filter at once', () => {
    const onClearAll = jest.fn()
    render(
      <ActiveFilters
        items={[
          { id: 'p', label: 'Periodo', value: 'Este año', onRemove: jest.fn() },
          { id: 's', label: 'Proveedor', value: 'Sur', onRemove: jest.fn() }
        ]}
        onClearAll={onClearAll}
      />
    )
    expect(screen.getByRole('list', { name: 'Filtros activos' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(onClearAll).toHaveBeenCalledTimes(1)
  })
})
