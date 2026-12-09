import '@testing-library/jest-dom'

import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { StepsNav, type StepsNavStatus } from './index'

const STEPS = ['Detalles', 'Adicionales', 'Complementos', 'Disponibilidad']
const step = (name: RegExp): HTMLElement => screen.getByRole('button', { name })

describe('StepsNav', () => {
  it('expone cada paso como botón con su posición y estado', () => {
    const statuses: StepsNavStatus[] = ['completed', 'current', 'error', 'blocked']
    render(<StepsNav steps={STEPS} active={1} statuses={statuses} />)
    expect(screen.getByRole('navigation', { name: 'Pasos' })).toBeInTheDocument()
    expect(step(/Paso 1 de 4: Detalles, completado/)).toHaveAttribute('data-status', 'completed')
    expect(step(/Paso 2 de 4: Adicionales, paso actual/)).toHaveAttribute('aria-current', 'step')
    expect(step(/Paso 3 de 4: Complementos, con errores/)).toHaveAttribute('data-status', 'error')
    expect(step(/Paso 4 de 4: Disponibilidad, bloqueado/)).toHaveAttribute('aria-disabled', 'true')
  })

  it('sin estados deduce: anteriores completados, siguientes pendientes', () => {
    render(<StepsNav steps={STEPS} active={2} />)
    expect(step(/Detalles, completado/)).toBeInTheDocument()
    expect(step(/Complementos, paso actual/)).toBeInTheDocument()
    expect(step(/Disponibilidad, pendiente/)).toBeInTheDocument()
  })

  it('avisa el paso elegido, también si está bloqueado, y nunca el actual', () => {
    const onSelect = jest.fn()
    render(<StepsNav steps={STEPS} active={1} statuses={['completed', 'current', 'pending', 'blocked']} onSelect={onSelect} />)
    fireEvent.click(step(/Detalles/))
    fireEvent.click(step(/Disponibilidad/))
    fireEvent.click(step(/Adicionales/))
    expect(onSelect.mock.calls).toEqual([[0], [3]])
  })

  it('con un guardado en curso no navega', () => {
    const onSelect = jest.fn()
    render(<StepsNav steps={STEPS} active={1} onSelect={onSelect} busy />)
    fireEvent.click(step(/Detalles/))
    expect(onSelect).not.toHaveBeenCalled()
    expect(step(/Detalles/)).toHaveAttribute('aria-disabled', 'true')
  })

  it('teclado: un solo punto de tabulación y flechas / Inicio / Fin mueven el foco', () => {
    render(<StepsNav steps={STEPS} active={1} />)
    expect(step(/Adicionales/)).toHaveAttribute('tabindex', '0')
    expect(step(/Detalles/)).toHaveAttribute('tabindex', '-1')
    step(/Adicionales/).focus()
    fireEvent.keyDown(step(/Adicionales/), { key: 'ArrowRight' })
    expect(step(/Complementos/)).toHaveFocus()
    fireEvent.keyDown(step(/Complementos/), { key: 'End' })
    expect(step(/Disponibilidad/)).toHaveFocus()
    fireEvent.keyDown(step(/Disponibilidad/), { key: 'ArrowRight' })
    expect(step(/Disponibilidad/)).toHaveFocus()
    fireEvent.keyDown(step(/Disponibilidad/), { key: 'Home' })
    expect(step(/Detalles/)).toHaveFocus()
    fireEvent.keyDown(step(/Detalles/), { key: 'ArrowLeft' })
    expect(step(/Detalles/)).toHaveFocus()
  })
})
