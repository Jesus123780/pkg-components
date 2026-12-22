import '@testing-library/jest-dom'

import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { clampEntryUnits, entryActionLabel, maxEntryUnits, parseEntryCost, STOCK_ENTRY_MAX, type StockEntryOrigin, StockEntryPanel } from './index'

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

describe('origen de las unidades', () => {
  const origins: StockEntryOrigin[] = [
    { id: 'BUY', title: 'Las compré', kind: 'link', actionLabel: 'Registrar la compra' },
    { id: 'COUNT', title: 'Las encontré al contar', note: 'required', effect: 'Entran al costo promedio.' },
    { id: 'OPENING', title: 'Ya las tenía', cost: 'required' },
    { id: 'MADE', title: 'Las preparé', cost: 'optional' }
  ]
  const pick = (name: string): void => { fireEvent.click(screen.getByRole('radio', { name })) }

  it('sin respuesta no pide la cantidad', () => {
    render(<StockEntryPanel currentStock={11} onConfirm={jest.fn()} origins={origins} />)
    expect(screen.getByRole('radiogroup', { name: '¿De dónde salen estas unidades?' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Unidades a agregar' })).toBeNull()
  })

  it('un origen que se registra en otra pantalla muestra su botón y no la cantidad', () => {
    const onOriginAction = jest.fn()
    render(<StockEntryPanel currentStock={11} defaultOrigin='BUY' onConfirm={jest.fn()} onOriginAction={onOriginAction} origins={origins} />)
    expect(screen.queryByRole('textbox', { name: 'Unidades a agregar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Registrar la compra' }))
    expect(onOriginAction).toHaveBeenCalledWith('BUY')
  })

  it('el motivo obligatorio bloquea hasta escribirlo y viaja recortado', async () => {
    const onConfirm = jest.fn().mockResolvedValue(true)
    render(<StockEntryPanel currentStock={11} onConfirm={onConfirm} origins={origins} />)
    pick('Las encontré al contar')
    expect(screen.getByText('Entran al costo promedio.')).toBeInTheDocument()
    fireEvent.change(input(), { target: { value: '3' } })
    expect(screen.getByRole('button', { name: 'Escribe el motivo' })).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox', { name: /Motivo/ }), { target: { value: ' Conteo de cierre ' } })
    await act(async () => { fireEvent.click(confirmButton()) })
    expect(onConfirm).toHaveBeenCalledWith(3, { origin: 'COUNT', unitCost: null, note: 'Conteo de cierre' })
    expect(screen.getByRole('textbox', { name: /Motivo/ })).toHaveValue('')
  })

  it('el costo es obligatorio en unas y opcional en otras', async () => {
    const onConfirm = jest.fn().mockResolvedValue(true)
    render(<StockEntryPanel currentStock={0} onConfirm={onConfirm} origins={origins} />)
    pick('Ya las tenía')
    fireEvent.change(input(), { target: { value: '2' } })
    expect(screen.getByRole('button', { name: 'Indica el costo por unidad' })).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox', { name: /Costo por unidad/ }), { target: { value: '2500' } })
    await act(async () => { fireEvent.click(confirmButton()) })
    expect(onConfirm).toHaveBeenLastCalledWith(2, { origin: 'OPENING', unitCost: '2500', note: null })
    pick('Las preparé')
    fireEvent.change(input(), { target: { value: '4' } })
    await act(async () => { fireEvent.click(confirmButton()) })
    expect(onConfirm).toHaveBeenLastCalledWith(4, { origin: 'MADE', unitCost: null, note: null })
  })

  it('las alternativas de un origen lo cambian con un clic', () => {
    const guided: StockEntryOrigin[] = [
      { id: 'COUNT', title: 'Las encontré', alternativesLabel: '¿Es alguna de estas?', alternatives: [{ id: 'OPENING', label: 'Ya las tenía al empezar' }] },
      { id: 'OPENING', title: 'Inicial', cost: 'required' }
    ]
    render(<StockEntryPanel currentStock={0} defaultOrigin='COUNT' onConfirm={jest.fn()} origins={guided} />)
    expect(screen.queryByRole('textbox', { name: /Costo por unidad/ })).toBeNull()
    expect(screen.getByRole('group', { name: '¿Es alguna de estas?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ya las tenía al empezar' }))
    expect(screen.getByRole('textbox', { name: /Costo por unidad/ })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: '¿Es alguna de estas?' })).toBeNull()
    // El botón pulsado ya no existe: el foco queda en la tarjeta del origen elegido.
    expect(screen.getByRole('radio', { name: 'Inicial' })).toHaveFocus()
  })

  it('parseEntryCost solo acepta montos mayores que cero', () => {
    expect(['', '0', 'x', '-1', '10.5'].map(parseEntryCost)).toEqual([null, null, null, null, '10.5'])
  })
})
