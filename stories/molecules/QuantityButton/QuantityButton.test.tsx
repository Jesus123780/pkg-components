import React, { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { QuantityButton } from './index'

it('edits the quantity and steps with the arrow keys within the allowed range', () => {
  const Counter = (): React.JSX.Element => {
    const [quantity, setQuantity] = useState(2)
    return <QuantityButton editable quantity={quantity} max={4} onChangeQuantity={setQuantity} />
  }

  render(<Counter />)
  const input = screen.getByRole('textbox', { name: 'Cantidad' })

  fireEvent.keyDown(input, { key: 'ArrowUp' })
  expect(input).toHaveValue('3')

  fireEvent.change(input, { target: { value: '99' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  fireEvent.keyDown(input, { key: 'ArrowUp' })
  expect(input).toHaveValue('4')
  expect(screen.getByRole('button', { name: 'Aumentar Cantidad' })).toBeDisabled()

  fireEvent.keyDown(input, { key: 'ArrowDown' })
  expect(input).toHaveValue('3')

  fireEvent.change(input, { target: { value: '-1' } })
  fireEvent.blur(input)
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  expect(input).toHaveValue('0')
  expect(screen.getByRole('button', { name: 'Disminuir Cantidad' })).toBeDisabled()
})

it('commitOnChange applies the typed quantity immediately, bounded to the range', () => {
  const onChange = jest.fn()
  const Counter = (): React.JSX.Element => {
    const [quantity, setQuantity] = useState(0)
    return <QuantityButton editable commitOnChange quantity={quantity} max={5} onChangeQuantity={(next) => { onChange(next); setQuantity(next) }} />
  }

  render(<Counter />)
  const input = screen.getByRole('textbox', { name: 'Cantidad' })

  fireEvent.change(input, { target: { value: '3' } })
  expect(onChange).toHaveBeenLastCalledWith(3)
  expect(input).toHaveValue('3')

  // Por encima del máximo: se aplica y se muestra el tope sin esperar a blur.
  fireEvent.change(input, { target: { value: '37' } })
  expect(onChange).toHaveBeenLastCalledWith(5)
  expect(input).toHaveValue('5')
  expect(screen.getByRole('button', { name: 'Aumentar Cantidad' })).toBeDisabled()

  // Campo vacío: no cambia la cantidad; al salir vuelve al valor vigente.
  onChange.mockClear()
  fireEvent.change(input, { target: { value: '' } })
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.blur(input)
  expect(input).toHaveValue('5')

  // No numérico: se ignora.
  fireEvent.change(input, { target: { value: '2a' } })
  expect(onChange).not.toHaveBeenCalled()
  expect(input).toHaveValue('5')
})

it('without commitOnChange the typed quantity waits for Enter or blur', () => {
  const onChange = jest.fn()
  render(<QuantityButton editable quantity={1} max={5} onChangeQuantity={onChange} />)
  const input = screen.getByRole('textbox', { name: 'Cantidad' })
  fireEvent.change(input, { target: { value: '4' } })
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.blur(input)
  expect(onChange).toHaveBeenCalledWith(4)
})
