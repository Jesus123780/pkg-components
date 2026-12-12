import React from 'react'
import { readFileSync } from 'fs'
import { join } from 'path'
import { fireEvent, render, screen } from '@testing-library/react'
import { AsideRecents } from './AsideRecents'

const entries = [
  { path: 'orders', name: 'Pedidos', icon: 'IconTicket' },
  { path: 'products', name: 'Productos', icon: 'IconBox' }
]

beforeEach(() => {
  window.localStorage.setItem('venty.aside.recents.v1', JSON.stringify({ s1: ['/orders', '/products'] }))
})

it('muestra los recientes con su contador', () => {
  render(<AsideRecents entries={entries} pathname='/products' scope='s1' badges={{ orders: { count: 2, label: 'pedidos nuevos' } }} />)
  expect(screen.getByRole('link', { name: 'Pedidos, 2 pedidos nuevos' })).toBeTruthy()
})

it('en modo plegable empieza cerrado y se abre desde el título', () => {
  render(<AsideRecents entries={entries} pathname='/products' scope='s1' collapsible />)
  const toggle = screen.getByRole('button', { name: 'Recientes' })
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('link', { name: 'Pedidos' })).toBeNull()
  fireEvent.click(toggle)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('link', { name: 'Pedidos' })).toBeTruthy()
})

it('la hoja de estilos oculta la lista plegada pese a su display propio', () => {
  // Jest mockea los CSS modules: se verifica la regla que hace efectivo `hidden` en el navegador.
  const css = readFileSync(join(__dirname, 'AsideRecents.module.css'), 'utf8')
  expect(css).toMatch(/\.list\[hidden\]\s*\{\s*display:\s*none;?\s*\}/)
})
