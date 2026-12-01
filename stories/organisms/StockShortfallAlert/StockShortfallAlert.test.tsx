import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

import { StockShortfallAlert } from './index'

const shortfall = { pId: 'p1', requested: 5, available: 2, reserved: 4, onHand: 6, message: 'x' }

describe('StockShortfallAlert', () => {
  it('desglose y "Ajustar a N"; queda hasta cerrar', () => {
    const onAdjust = jest.fn()
    const onDismiss = jest.fn()
    render(<StockShortfallAlert shortfall={shortfall} productName='Combo' onAdjust={onAdjust} onDismiss={onDismiss} />)
    expect(screen.getByRole('alert').textContent).toContain('Existencias 6 · Reservadas 4 · Disponibles 2')
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar a 2' }))
    expect(onAdjust).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onDismiss).toHaveBeenCalled()
  })

  it('sin disponibles ofrece quitar la línea; sin faltante no pinta nada', () => {
    const { rerender } = render(<StockShortfallAlert shortfall={{ ...shortfall, available: 0, onHand: null }} onAdjust={jest.fn()} onDismiss={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Quitar del carrito' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('Reservadas 4 · Disponibles 0')
    rerender(<StockShortfallAlert shortfall={null} onDismiss={jest.fn()} />)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('complemento (EXTRA): nombre del servidor, pide revisar complementos y solo ofrece cerrar', () => {
    const onAdjust = jest.fn()
    render(<StockShortfallAlert shortfall={{ ...shortfall, pId: 'ex1', unitType: 'EXTRA', name: 'Queso extra' }} productName={null} onAdjust={onAdjust} onDismiss={jest.fn()} />)
    expect(screen.getByRole('alert').textContent).toContain('Stock insuficiente: Queso extra')
    expect(screen.getByText('Revisa los complementos de los productos del pedido.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Ajustar|Quitar/ })).toBeNull()
    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Cerrar'])
  })

  it('producto: el nombre del servidor tiene prioridad sobre el de la línea', () => {
    render(<StockShortfallAlert shortfall={{ ...shortfall, unitType: 'PRODUCT', name: 'Combo real' }} productName='Combo' onAdjust={jest.fn()} onDismiss={jest.fn()} />)
    expect(screen.getByRole('alert').textContent).toContain('Stock insuficiente: Combo real')
    expect(screen.getByRole('button', { name: 'Ajustar a 2' })).toBeTruthy()
  })
})
