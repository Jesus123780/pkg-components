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
