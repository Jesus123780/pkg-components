import '@testing-library/jest-dom'

import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { clampEntryUnits, entryActionLabel, maxEntryUnits, STOCK_ENTRY_MAX, StockEntryPanel } from './index'

const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox', { name: 'Unidades a agregar' })
const confirmButton = (): HTMLElement => screen.getByRole('button', { name: /Agregar|Indica|Registrando/ })
const summary = (): string => (screen.getByText('Resultante').closest('dl')?.textContent ?? '').replace(/\s+/g, ' ')

describe('reglas de la entrada', () => {
  it('acota a enteros entre 0 y lo que cabe hasta el máximo', () => {
    expect(clampEntryUnits(5, 220)).toBe(5)
    expect(clampEntryUnits(-3, 220)).toBe(0)
    expect(clampEntryUnits(2.9, 220)).toBe(2)
    expect(clampEntryUnits(Number.NaN, 220)).toBe(0)
    expect(clampEntryUnits(Number.POSITIVE_INFINITY, 220)).toBe(0)
    expect(clampEntryUnits(50, 90, 100)).toBe(10)
    expect(maxEntryUnits(220)).toBe(STOCK_ENTRY_MAX - 220)
    expect(maxEntryUnits(STOCK_ENTRY_MAX)).toBe(0)
    expect(maxEntryUnits(-4, 10)).toBe(10)
  })

  it('el texto del botón nunca dice «+0»', () => {
    expect(entryActionLabel(0)).toBe('Indica las unidades')
    expect(entryActionLabel(1)).toBe('Agregar 1 unidad')
    expect(entryActionLabel(10)).toBe('Agregar 10 unidades')
    expect(entryActionLabel(10, true)).toBe('Registrando entrada…')
  })
})

describe('StockEntryPanel', () => {
  it('muestra el stock actual y el botón deshabilitado sin unidades', () => {
    render(<StockEntryPanel currentStock={220} onConfirm={jest.fn()} />)
    expect(screen.getByText('Stock actual')).toBeInTheDocument()
    expect(summary()).toContain('Actual220')
    expect(confirmButton()).toBeDisabled()
    expect(confirmButton()).toHaveTextContent('Indica las unidades')
    expect(screen.queryByText('Agotado')).toBeNull()
  })

  it('escribir la cantidad actualiza el resumen y el texto del botón', () => {
    render(<StockEntryPanel currentStock={220} onConfirm={jest.fn()} />)
    fireEvent.change(input(), { target: { value: '10' } })
    expect(summary()).toContain('Ingresan+10')
    expect(summary()).toContain('Resultante230')
    expect(confirmButton()).toBeEnabled()
    expect(confirmButton()).toHaveTextContent('Agregar 10 unidades')
  })

  it('no admite negativos, texto ni superar el máximo', () => {
    render(<StockEntryPanel currentStock={90} maxStock={100} onConfirm={jest.fn()} />)
    fireEvent.change(input(), { target: { value: '-5' } })
    expect(confirmButton()).toBeDisabled()
    fireEvent.change(input(), { target: { value: 'abc' } })
    expect(confirmButton()).toBeDisabled()
    fireEvent.change(input(), { target: { value: '500' } })
    expect(input()).toHaveValue('10')
    expect(summary()).toContain('Resultante100')
  })

  it('confirma con las unidades escritas y limpia la cantidad al aplicarse', async () => {
    const onConfirm = jest.fn().mockResolvedValue(true)
    render(<StockEntryPanel currentStock={220} onConfirm={onConfirm} />)
    fireEvent.change(input(), { target: { value: '10' } })
    await act(async () => { fireEvent.click(confirmButton()) })
    expect(onConfirm).toHaveBeenCalledWith(10)
    expect(input()).toHaveValue('0')
    expect(confirmButton()).toBeDisabled()
  })

  it('un doble clic registra un solo movimiento', async () => {
    let resolve: (value: boolean) => void = () => {}
    const onConfirm = jest.fn(() => new Promise<boolean>(done => { resolve = done }))
    render(<StockEntryPanel currentStock={220} onConfirm={onConfirm} />)
    fireEvent.change(input(), { target: { value: '4' } })
    const button = confirmButton()
    fireEvent.click(button)
    fireEvent.click(button)
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(confirmButton()).toHaveTextContent('Registrando entrada…')
    await act(async () => { resolve(true) })
  })

  it('si la entrada no se aplica conserva la cantidad para reintentar', async () => {
    const onConfirm = jest.fn().mockResolvedValue(false)
    render(<StockEntryPanel currentStock={220} onConfirm={onConfirm} />)
    fireEvent.change(input(), { target: { value: '7' } })
    await act(async () => { fireEvent.click(confirmButton()) })
    expect(input()).toHaveValue('7')
    expect(confirmButton()).toBeEnabled()
  })

  it('con loading externo o disabled no permite confirmar', () => {
    const { rerender } = render(<StockEntryPanel currentStock={5} onConfirm={jest.fn()} loading />)
    expect(confirmButton()).toBeDisabled()
    expect(input()).toBeDisabled()
    rerender(<StockEntryPanel currentStock={5} onConfirm={jest.fn()} disabled />)
    expect(input()).toBeDisabled()
  })

  it('marca «Agotado» sin existencias y avisa al llegar al máximo', () => {
    const { rerender } = render(<StockEntryPanel currentStock={0} onConfirm={jest.fn()} />)
    expect(screen.getByText('Agotado')).toBeInTheDocument()
    rerender(<StockEntryPanel currentStock={100} maxStock={100} onConfirm={jest.fn()} />)
    expect(screen.getByText('El stock ya está en el máximo permitido.')).toBeInTheDocument()
  })
})

describe('formato de unidades', () => {
  it('muestra enteros sin separador de miles (no se confunden con decimales)', () => {
    render(<StockEntryPanel currentStock={6990} onConfirm={jest.fn()} />)
    expect(summary()).toContain('Actual6990')
    expect(summary()).not.toContain('6.990')
    fireEvent.change(input(), { target: { value: '1500' } })
    expect(summary()).toContain('Ingresan+1500')
    expect(summary()).toContain('Resultante8490')
    expect(confirmButton()).toHaveTextContent('Agregar 1500 unidades')
  })
})
