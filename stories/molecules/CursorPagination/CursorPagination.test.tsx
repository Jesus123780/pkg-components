import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { CursorPagination } from './index'

describe('CursorPagination', () => {
  it('no se muestra con una sola página', () => {
    const { container } = render(<CursorPagination hasNext={false} hasPrevious={false} onNext={jest.fn()} onPrevious={jest.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('habilita solo la dirección disponible y anuncia la posición', () => {
    const onNext = jest.fn()
    const onPrevious = jest.fn()
    render(<CursorPagination hasNext hasPrevious={false} label='1–6 de 20' onNext={onNext} onPrevious={onPrevious} />)
    expect(screen.getByRole('navigation', { name: 'Paginación' })).toBeInTheDocument()
    expect(screen.getByText('1–6 de 20')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(onNext).toHaveBeenCalledTimes(1)
    expect(onPrevious).not.toHaveBeenCalled()
  })

  it('bloquea ambos botones mientras carga', () => {
    render(<CursorPagination hasNext hasPrevious loading onNext={jest.fn()} onPrevious={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled()
  })
})
