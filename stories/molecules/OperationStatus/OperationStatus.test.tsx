import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { OperationStatus } from './index'

it('resultado desconocido: se anuncia como alerta con sus consecuencias', () => {
  render(
    <OperationStatus
      tone='unknown'
      title='No sabemos si el cobro quedó registrado'
      reference='T-1'
      facts={[{ label: '¿Se registró el dinero?', value: 'Sin confirmar', tone: 'review' }]}
      actions={<button type='button'>Verificar cobro anterior</button>}
    />
  )
  const panel = screen.getByRole('alert', { name: 'No sabemos si el cobro quedó registrado' })
  expect(panel).toHaveTextContent('T-1')
  expect(panel).toHaveTextContent('¿Se registró el dinero?')
  expect(panel).toHaveTextContent('Sin confirmar')
  expect(screen.getByRole('button', { name: 'Verificar cobro anterior' })).toBeInTheDocument()
})

it('aviso corregible: región de estado (no interrumpe), sin hechos ni acciones vacías', () => {
  const { container } = render(<OperationStatus tone='warning' title='Inventario insuficiente' />)
  expect(screen.getByRole('status', { name: 'Inventario insuficiente' })).toBeInTheDocument()
  expect(container.querySelector('dl')).toBeNull()
})
