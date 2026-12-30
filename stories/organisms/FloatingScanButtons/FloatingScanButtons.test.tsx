import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { FloatingScanButtons } from './index'

const payments = (): HTMLElement | null => screen.queryByTitle('Verificar pago con QR de Nequi')

describe('FloatingScanButtons', () => {
  it('sin onOpenPayments no ofrece verificar pagos', () => {
    render(<FloatingScanButtons onOpenBarcodeModal={jest.fn()} onOpenQRModal={jest.fn()} />)
    expect(payments()).toBeNull()
  })

  it('verificar pagos llama a su acción y cierra el panel', () => {
    const onOpenPayments = jest.fn()
    render(<FloatingScanButtons onOpenPayments={onOpenPayments} />)
    const trigger = screen.getByLabelText('Abrir opciones de escaneo')
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(screen.getByTitle('Verificar pago con QR de Nequi'))
    expect(onOpenPayments).toHaveBeenCalledTimes(1)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('el panel solo crece con la tercera opción', () => {
    const panel = (): HTMLElement | null => document.getElementById(screen.getByLabelText('Abrir opciones de escaneo').getAttribute('aria-controls') ?? '')
    const { rerender } = render(<FloatingScanButtons onOpenPayments={jest.fn()} />)
    expect(panel()?.getAttribute('data-tall')).toBe('true')
    rerender(<FloatingScanButtons />)
    expect(panel()?.getAttribute('data-tall')).toBe('false')
  })
})
