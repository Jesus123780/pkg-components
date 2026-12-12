import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { RecipientPicker, type RecipientPickerProps } from './index'

const base: RecipientPickerProps = {
  sources: [{ id: 'CLIENTS', label: 'Clientes' }, { id: 'WHATSAPP', label: 'Contactos de WhatsApp' }],
  source: 'CLIENTS',
  onSourceChange: jest.fn(),
  items: [{ id: 'c1', label: 'Ana', detail: '300 111 2233' }],
  selected: [],
  onChange: jest.fn(),
  query: '',
  onQueryChange: jest.fn()
}

it('cambia de origen con botones accesibles', () => {
  const onSourceChange = jest.fn()
  render(<RecipientPicker {...base} onSourceChange={onSourceChange} />)
  expect(screen.getByRole('button', { name: 'Clientes' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'Contactos de WhatsApp' }))
  expect(onSourceChange).toHaveBeenCalledWith('WHATSAPP')
})

it('un error se muestra con reintento y sin lista', () => {
  const onRetry = jest.fn()
  render(<RecipientPicker {...base} error='No conectado.' onRetry={onRetry} />)
  expect(screen.getByRole('alert').textContent).toContain('No conectado.')
  expect(screen.queryByText('Ana')).toBeNull()
  fireEvent.click(screen.getByText('Reintentar'))
  expect(onRetry).toHaveBeenCalled()
})

it('origen no disponible explica el motivo', () => {
  render(<RecipientPicker {...base} sources={[{ id: 'CLIENTS', label: 'Clientes', unavailableReason: 'Necesitas permiso para ver clientes.' }, base.sources[1]]} />)
  expect(screen.getByText('Necesitas permiso para ver clientes.')).toBeTruthy()
  expect(screen.queryByText('Ana')).toBeNull()
})

it('avisa cuando la lista está recortada', () => {
  render(<RecipientPicker {...base} truncated />)
  expect(screen.getByText('Se muestran los primeros 1. Escribe para encontrar más.')).toBeTruthy()
})
