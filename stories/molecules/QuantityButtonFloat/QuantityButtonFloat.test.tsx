import '@testing-library/jest-dom'

import { fireEvent, render, screen } from '@testing-library/react'
import React, { useState } from 'react'

import { QuantityButtonFloat } from './index'

interface HarnessProps {
  keepWhileEmpty?: boolean
  max?: number
  onChange: jest.Mock
  onSuccess: jest.Mock
  onCancel: jest.Mock
}

/** Cart-like owner: a quantity of 0 would remove the line; quantities are capped to `max`. */
const Harness = ({ keepWhileEmpty, max = 9999, onChange, onSuccess, onCancel }: HarnessProps): React.ReactElement => {
  const [quantity, setQuantity] = useState(3)
  return (
    <QuantityButtonFloat
      open editable editing label='Cantidad' keepWhileEmpty={keepWhileEmpty} quantity={quantity}
      handleChangeQuantity={(event) => { onChange(event.target.value); setQuantity(Math.min(max, Number(event.target.value))) }}
      handleSuccessUpdateQuantity={onSuccess}
      handleCancelUpdateQuantity={onCancel}
    />
  )
}
const mocks = (): Pick<HarnessProps, 'onChange' | 'onSuccess' | 'onCancel'> => ({ onChange: jest.fn(), onSuccess: jest.fn(), onCancel: jest.fn() })

describe('QuantityButtonFloat: edición con keepWhileEmpty', () => {
  it('borrar todo el valor no reporta 0 y permite seguir editando', () => {
    const handlers = mocks()
    render(<Harness keepWhileEmpty {...handlers} />)
    const input = screen.getByRole('textbox', { name: 'Cantidad' })

    fireEvent.change(input, { target: { value: '' } })
    expect(handlers.onChange).not.toHaveBeenCalled()
    expect(input).toHaveValue('')

    fireEvent.change(input, { target: { value: '0' } })
    expect(handlers.onChange).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '12' } })
    expect(handlers.onChange).toHaveBeenLastCalledWith(12)
    expect(input).toHaveValue('12')

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(handlers.onSuccess).toHaveBeenCalledTimes(1)
    expect(handlers.onCancel).not.toHaveBeenCalled()
  })

  it('confirmar con el campo vacío o en 0 cancela la edición en lugar de aplicar 0', () => {
    const handlers = mocks()
    render(<Harness keepWhileEmpty {...handlers} />)
    const input = screen.getByRole('textbox', { name: 'Cantidad' })

    fireEvent.change(input, { target: { value: '' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(handlers.onCancel).toHaveBeenCalledTimes(1)

    fireEvent.change(input, { target: { value: '0' } })
    fireEvent.click(screen.getAllByRole('button')[1])
    expect(handlers.onCancel).toHaveBeenCalledTimes(2)
    expect(handlers.onSuccess).not.toHaveBeenCalled()
    expect(handlers.onChange).not.toHaveBeenCalled()
  })

  it('muestra la cantidad que el dueño corrige (tope de stock)', () => {
    const handlers = mocks()
    render(<Harness keepWhileEmpty max={5} {...handlers} />)
    const input = screen.getByRole('textbox', { name: 'Cantidad' })
    fireEvent.change(input, { target: { value: '80' } })
    expect(handlers.onChange).toHaveBeenLastCalledWith(80)
    expect(input).toHaveValue('5')
  })

  it('Escape cancela la edición', () => {
    const handlers = mocks()
    render(<Harness keepWhileEmpty {...handlers} />)
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Cantidad' }), { key: 'Escape' })
    expect(handlers.onCancel).toHaveBeenCalledTimes(1)
  })

  it('sin keepWhileEmpty conserva el comportamiento anterior: vacío reporta 0', () => {
    const handlers = mocks()
    render(<Harness {...handlers} />)
    const input = screen.getByRole('textbox', { name: 'Cantidad' })
    fireEvent.change(input, { target: { value: '' } })
    expect(handlers.onChange).toHaveBeenLastCalledWith(0)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(handlers.onSuccess).toHaveBeenCalledTimes(1)
  })

  it('cancelar y confirmar tienen nombre propio', () => {
    const handlers = mocks()
    render(<Harness keepWhileEmpty {...handlers} />)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Cantidad' }))
    expect(handlers.onSuccess).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar cambio de Cantidad' }))
    expect(handlers.onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('QuantityButtonFloat: tope de cantidad', () => {
  it('con handleIncrementLimit el «+» explica el tope y no suma', () => {
    const add = jest.fn(); const limit = jest.fn()
    const { rerender } = render(<QuantityButtonFloat open label='Cantidad' quantity={3} disableIncrement handleIncrement={add} handleIncrementLimit={limit} />)
    const plus = screen.getByRole('button', { name: 'Aumentar Cantidad' })
    expect(plus).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(plus)
    expect(limit).toHaveBeenCalledTimes(1)
    expect(add).not.toHaveBeenCalled()

    rerender(<QuantityButtonFloat open label='Cantidad' quantity={3} disabled disableIncrement handleIncrement={add} handleIncrementLimit={limit} />)
    expect(plus).toBeDisabled()
    rerender(<QuantityButtonFloat open label='Cantidad' quantity={2} handleIncrement={add} handleIncrementLimit={limit} />)
    expect(plus).not.toHaveAttribute('aria-disabled')
    fireEvent.click(plus)
    expect(add).toHaveBeenCalledTimes(1)
  })

  it('sin handleIncrementLimit queda deshabilitado de forma nativa', () => {
    render(<QuantityButtonFloat open label='Cantidad' quantity={3} disableIncrement />)
    expect(screen.getByRole('button', { name: 'Aumentar Cantidad' })).toBeDisabled()
  })
})
