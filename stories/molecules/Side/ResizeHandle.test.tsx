import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { ResizeHandle } from './ResizeHandle'

const setup = (side: 'left' | 'right' = 'right', width = 500): { handle: HTMLElement, onResize: jest.Mock, onResizeEnd: jest.Mock } => {
  const onResize = jest.fn()
  const onResizeEnd = jest.fn()
  render(<ResizeHandle max={900} min={380} onResize={onResize} onResizeEnd={onResizeEnd} side={side} step={20} width={width} />)
  return { handle: screen.getByRole('separator', { name: 'Redimensionar panel' }), onResize, onResizeEnd }
}

describe('ResizeHandle', () => {
  it('expone el ancho como separador accesible', () => {
    const { handle } = setup()
    expect(handle).toHaveAttribute('aria-orientation', 'vertical')
    expect(handle).toHaveAttribute('aria-valuenow', '500')
    expect(handle).toHaveAttribute('tabindex', '0')
  })

  it('panel a la derecha: flecha izquierda ensancha, derecha estrecha, Shift ×4 y se persiste', () => {
    const { handle, onResize, onResizeEnd } = setup()
    fireEvent.keyDown(handle, { key: 'ArrowLeft' })
    fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true })
    expect(onResize.mock.calls).toEqual([[520], [420]])
    expect(onResizeEnd.mock.calls).toEqual([[520], [420]])
  })

  it('Home y End van a los límites; nunca sale de min/max', () => {
    const { handle, onResize } = setup('right', 890)
    fireEvent.keyDown(handle, { key: 'ArrowLeft' })
    fireEvent.keyDown(handle, { key: 'Home' })
    fireEvent.keyDown(handle, { key: 'End' })
    expect(onResize.mock.calls).toEqual([[900], [380], [900]])
  })

  it('panel a la izquierda: la flecha derecha ensancha', () => {
    const { handle, onResize } = setup('left')
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(onResize).toHaveBeenCalledWith(520)
  })

  it('ignora otras teclas (no interfiere con atajos del POS)', () => {
    const { handle, onResize } = setup()
    fireEvent.keyDown(handle, { key: 'Enter' })
    fireEvent.keyDown(handle, { key: 'F4' })
    expect(onResize).not.toHaveBeenCalled()
  })
})
