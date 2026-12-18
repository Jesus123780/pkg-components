import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { AnimationsNumber } from './index'

const columns = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-digit]'))

describe('AnimationsNumber', () => {
  it('expone el valor completo una sola vez a tecnologías de asistencia', () => {
    const { container } = render(<AnimationsNumber text='3000' />)
    expect(screen.getByText('3000')).toBeInTheDocument()
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
  })

  it('usa 0.00 por defecto', () => {
    render(<AnimationsNumber />)
    expect(screen.getByText('0.00')).toBeInTheDocument()
  })

  it('crea una columna por dígito y deja los símbolos fijos', () => {
    const { container } = render(<AnimationsNumber text='$ 1.234,50' />)
    expect(columns(container).map((column) => column.dataset.digit).join('')).toBe('123450')
    expect(container.textContent).toContain('$')
  })

  it('arranca en 0 y rueda hasta cada dígito, con retardo de derecha a izquierda', () => {
    jest.useFakeTimers()
    const { container } = render(<AnimationsNumber text='3000' stagger={50} />)
    const reels = columns(container).map((column) => column.firstElementChild as HTMLElement)
    expect(reels[0].style.transform).toBe('translateY(-0%)')
    act(() => { jest.runOnlyPendingTimers() })
    expect(reels[0].style.transform).toBe('translateY(-30%)')
    expect(reels[0].style.transitionDelay).toBe('150ms')
    expect(reels[3].style.transitionDelay).toBe('0ms')
    jest.useRealTimers()
  })

  it('conserva las columnas al cambiar el valor (sin claves duplicadas)', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {})
    const { container, rerender } = render(<AnimationsNumber text='1000' />)
    const first = columns(container)[3]
    rerender(<AnimationsNumber text='1009' />)
    expect(columns(container)[3]).toBe(first)
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('no renderiza columnas con texto vacío', () => {
    const { container } = render(<AnimationsNumber text='' />)
    expect(columns(container)).toHaveLength(0)
  })
})
