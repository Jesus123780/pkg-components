import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { DeliveryTime } from './index'

/** El elemento, o un fallo claro si no existe. */
const must = <T,>(value: T | null): T => {
  if (value === null) throw new Error('No existe el elemento')
  return value
}

describe('DeliveryTime', () => {
  it('muestra el campo vacío cuando no hay un tiempo válido e impide guardarlo', () => {
    const save = jest.fn()
    const close = jest.fn()
    const { rerender } = render(<DeliveryTime createDeliveryTime={save} deliveryTime='0' isOpen setDeliveryTimeOpen={close} />)
    const input = screen.getByRole('spinbutton', { name: 'Tiempo estimado' })
    expect(input).toHaveValue(null)
    expect(input).toHaveAccessibleDescription('Entre 1 y 60 minutos.')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    fireEvent.submit(must(input.closest('form')))
    expect(save).not.toHaveBeenCalled()
    expect(close).not.toHaveBeenCalled()

    rerender(<DeliveryTime createDeliveryTime={save} deliveryTime='61' isOpen setDeliveryTimeOpen={close} />)
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    fireEvent.submit(must(input.closest('form')))
    expect(save).not.toHaveBeenCalled()
  })

  it('envía el valor válido como número tanto por el botón como por el formulario', () => {
    const save = jest.fn()
    const close = jest.fn()
    const { rerender } = render(<DeliveryTime createDeliveryTime={save} deliveryTime='30' isOpen setDeliveryTimeOpen={close} />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(save).toHaveBeenLastCalledWith(30)
    expect(close).toHaveBeenCalledTimes(1)
    rerender(<DeliveryTime createDeliveryTime={save} deliveryTime='60' isOpen setDeliveryTimeOpen={close} />)
    fireEvent.submit(must(screen.getByRole('spinbutton').closest('form')))
    expect(save).toHaveBeenLastCalledWith(60)
    expect(close).toHaveBeenCalledTimes(2)
  })

  it('respeta el contrato del campo y mantiene cancelar disponible durante la carga', () => {
    const change = jest.fn()
    const { rerender } = render(<DeliveryTime deliveryTime='20' handleDeliveryTimeChange={change} isOpen />)
    const input = screen.getByRole('spinbutton')
    fireEvent.change(input, { target: { value: '45' } })
    expect(change).toHaveBeenLastCalledWith('45')
    fireEvent.change(input, { target: { value: '' } })
    expect(change).toHaveBeenLastCalledWith('')
    rerender(<DeliveryTime deliveryTime='20' isOpen loading />)
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled()
  })
})
