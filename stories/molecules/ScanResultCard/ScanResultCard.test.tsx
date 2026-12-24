import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ScanResultCard } from './index'

describe('ScanResultCard', () => {
  it('producto encontrado: muestra nombre, precio y cantidad, y suma o quita unidades', () => {
    const onIncrement = jest.fn()
    const onDecrement = jest.fn()
    render(
      <ScanResultCard
        status='found' name='Pepsi 400 ml' price='$ 3.500' note='12 disponibles' quantity={2}
        onIncrement={onIncrement} onDecrement={onDecrement}
      />
    )
    expect(screen.getByRole('region', { name: 'Producto leído: Pepsi 400 ml' })).toBeInTheDocument()
    expect(screen.getByText('$ 3.500')).toBeInTheDocument()
    expect(screen.getByText('12 disponibles')).toBeInTheDocument()
    const stepper = screen.getByRole('group', { name: 'Cantidad de Pepsi 400 ml' })
    expect(stepper).toHaveTextContent('2')
    fireEvent.click(screen.getByRole('button', { name: 'Sumar una unidad' }))
    fireEvent.click(screen.getByRole('button', { name: 'Quitar una unidad' }))
    expect(onIncrement).toHaveBeenCalledTimes(1)
    expect(onDecrement).toHaveBeenCalledTimes(1)
  })

  it('con una sola unidad el botón de quitar avisa que saca el producto del carrito', () => {
    render(<ScanResultCard status='found' name='Pan' quantity={1} onIncrement={jest.fn()} onDecrement={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Quitar del carrito' })).toBeInTheDocument()
  })

  it('anima el número hacia arriba al subir y hacia abajo al bajar', () => {
    const props = { status: 'found' as const, name: 'Pan', onIncrement: jest.fn(), onDecrement: jest.fn() }
    const { container, rerender } = render(<ScanResultCard {...props} quantity={1} />)
    expect(container.querySelector('[class*="value--"]')).toBeNull()
    rerender(<ScanResultCard {...props} quantity={2} />)
    expect(container.querySelector('[class*="value--up"]')).toHaveTextContent('2')
    rerender(<ScanResultCard {...props} quantity={1} />)
    expect(container.querySelector('[class*="value--down"]')).toHaveTextContent('1')
  })

  it('sin más existencias: explica el motivo y bloquea sumar, no quitar', () => {
    const onIncrement = jest.fn()
    render(
      <ScanResultCard
        status='found' name='Pan' quantity={3} incrementBlocked='Sin más existencias'
        onIncrement={onIncrement} onDecrement={jest.fn()}
      />
    )
    expect(screen.getByText('Sin más existencias')).toBeInTheDocument()
    const add = screen.getByRole('button', { name: 'Sumar una unidad' })
    expect(add).toBeDisabled()
    fireEvent.click(add)
    expect(onIncrement).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Quitar una unidad' })).toBeEnabled()
  })

  it('código sin producto: ofrece crearlo con el código leído', () => {
    const onCreate = jest.fn()
    const onDismiss = jest.fn()
    render(<ScanResultCard status='not_found' code='23423423' onCreate={onCreate} onDismiss={onDismiss} />)
    expect(screen.getByText('No encontramos este producto')).toBeInTheDocument()
    expect(screen.getByText('Código 23423423')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Crear producto/ }))
    expect(onCreate).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('sin permiso para crear solo informa', () => {
    render(<ScanResultCard status='not_found' code='123' />)
    expect(screen.queryByRole('button', { name: /Crear producto/ })).toBeNull()
  })

  it('mientras busca no ofrece acciones', () => {
    render(<ScanResultCard status='loading' code='123' onDismiss={jest.fn()} />)
    expect(screen.getByText('Buscando producto…')).toBeInTheDocument()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
})
