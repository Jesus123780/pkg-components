import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import React from 'react'

import { CreateExtra } from './index'

jest.mock('../../../assets/images/sales.webp', () => 'sales.webp')

const originalMatchMedia = window.matchMedia
const listeners = new Set<() => void>()
let viewport = { width: 0, height: 0 }

/** Evalúa los límites max-width / max-height de la consulta contra el viewport simulado. */
const matchesViewport = (query: string): boolean => query.split(',').some(part => {
  const limits = Array.from(part.matchAll(/\(max-(width|height): (\d+)px\)/g))
  return limits.length > 0 &&
    limits.every(([, side, limit]) => viewport[side as 'width' | 'height'] <= Number(limit))
})

const resizeTo = (width: number, height: number): void => {
  viewport = { width, height }
  listeners.forEach(listener => listener())
}

const renderAt = (width: number, height: number): HTMLElement => {
  resizeTo(width, height)
  render(<CreateExtra LineItems={{ Lines: [{ exPid: '1', extraName: 'Queso', extraPrice: 2500 }] }} modal />)
  return screen.getByRole('dialog')
}

const bodyHeight = (dialog: HTMLElement): string | undefined =>
  dialog.querySelector<HTMLElement>('.modal_body')?.style.height

describe('CreateExtra modal height', () => {
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      get matches () { return matchesViewport(query) },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener)
    })) as unknown as typeof window.matchMedia
  })

  afterEach(() => {
    window.matchMedia = originalMatchMedia
    listeners.clear()
  })

  it.each([
    ['a portrait phone', 360, 740],
    ['a portrait tablet', 768, 1024],
    ['a landscape phone', 844, 390],
    ['a large landscape phone', 915, 412]
  ])('fills the screen on %s', (_, width, height) => {
    const dialog = renderAt(width, height)
    expect(dialog).toHaveClass('fullscreen')
    expect(dialog.style.height).toBe('')
    expect(bodyHeight(dialog)).toBe('100%')
  })

  it.each([
    ['a landscape tablet', 1024, 768],
    ['desktop', 1280, 740],
    ['a short desktop window', 1280, 500]
  ])('keeps 60vh on %s', (_, width, height) => {
    const dialog = renderAt(width, height)
    expect(dialog).not.toHaveClass('fullscreen')
    expect(dialog.style.height).toBe('60vh')
    expect(bodyHeight(dialog)).toBe('60vh')
  })

  it('follows the device rotation', () => {
    const dialog = renderAt(1024, 768)
    act(() => resizeTo(768, 1024))
    expect(dialog).toHaveClass('fullscreen')
    act(() => resizeTo(1024, 768))
    expect(dialog).not.toHaveClass('fullscreen')
  })
})
