import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { LayoutSwitcher } from './index'

describe('LayoutSwitcher', () => {
  afterEach(cleanup)

  it('con etiquetas: el nombre sale del texto y la etiqueta va en su propio slot', () => {
    const { container } = render(<LayoutSwitcher layout='columns' setLayout={() => undefined} ariaLabel='Vista' />)
    expect(screen.getByRole('button', { name: 'Lista' }).getAttribute('aria-label')).toBeNull()
    expect(container.querySelectorAll('[data-layout-switcher-label]')).toHaveLength(2)
  })

  it('solo iconos: sin texto visible, el nombre va en aria-label y title', () => {
    const { container } = render(<LayoutSwitcher layout='columns' setLayout={() => undefined} ariaLabel='Vista' showLabels={false} />)
    const list = screen.getByRole('button', { name: 'Lista' })
    expect(list.getAttribute('aria-label')).toBe('Lista')
    expect(list.getAttribute('title')).toBe('Lista')
    expect(list.textContent).toBe('')
    expect(container.querySelector('[data-layout-switcher-label]')).toBeNull()
    expect(screen.getByRole('button', { name: 'Columnas' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('cambia la vista al pulsar el otro botón', () => {
    const setLayout = jest.fn()
    render(<LayoutSwitcher layout='columns' setLayout={setLayout} ariaLabel='Vista' showLabels={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lista' }))
    expect(setLayout).toHaveBeenCalledWith('list')
  })

  it('deshabilitado no cambia la vista', () => {
    const setLayout = jest.fn()
    render(<LayoutSwitcher layout='columns' setLayout={setLayout} ariaLabel='Vista' disabled />)
    fireEvent.click(screen.getByRole('button', { name: 'Lista' }))
    expect(setLayout).not.toHaveBeenCalled()
  })
})

describe('LayoutSwitcher con vistas propias', () => {
  afterEach(cleanup)

  const options = [
    { value: 'table' as const, label: 'Tabla', icon: 'IconListBullet' },
    { value: 'cards' as const, label: 'Tarjetas', icon: 'IconGrid' }
  ]

  it('marca la activa y notifica su valor, también con teclado', () => {
    const setLayout = jest.fn()
    render(<LayoutSwitcher layout='table' options={options} setLayout={setLayout} />)
    const table = screen.getByRole('button', { name: 'Tabla' })
    expect(table.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(table, { key: 'ArrowRight' })
    fireEvent.click(screen.getByRole('button', { name: 'Tarjetas' }))
    expect(setLayout.mock.calls).toEqual([['cards'], ['cards']])
  })
})
