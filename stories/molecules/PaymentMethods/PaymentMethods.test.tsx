import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

jest.mock('../Slider', () => ({ Carousel: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }))
jest.mock('../../atoms', () => ({
  Icon: ({ icon }: { icon: string }) => <i data-icon={icon} />,
  Column: ({ children, className }: { children: React.ReactNode, className?: string }) => <div className={className}>{children}</div>,
  Text: ({ children }: { children: React.ReactNode }) => <span>{children}</span>
}))

// eslint-disable-next-line import/first
import { PaymentMethods, type Methods } from './index'

const methods: Methods[] = [
  { id: 'cash', name: 'Efectivo', icon: 'IconDollar' },
  { id: 'card', name: 'Tarjeta (datáfono externo)', icon: 'IconCreditCard' },
  { id: 'transfer', name: 'Transferencia bancaria', icon: 'IconTransfer' }
]

it('grid: radio group con nombres completos y un único seleccionado', () => {
  render(<PaymentMethods layout='grid' methods={methods} payId='card' dispatch={jest.fn()} />)
  expect(screen.getByRole('radiogroup', { name: 'Medios de pago' })).toBeInTheDocument()
  const card = screen.getByRole('radio', { name: /Tarjeta \(datáfono externo\)/ })
  expect(card).toHaveAttribute('aria-checked', 'true')
  expect(card).toHaveAttribute('tabindex', '0')
  expect(screen.getByRole('radio', { name: /Efectivo/ })).toHaveAttribute('tabindex', '-1')
})

it('grid: clic selecciona con la acción existente del reducer', () => {
  const dispatch = jest.fn()
  render(<PaymentMethods layout='grid' methods={methods} payId='' dispatch={dispatch} />)
  fireEvent.click(screen.getByRole('radio', { name: /Transferencia/ }))
  expect(dispatch).toHaveBeenCalledWith({ type: 'PAYMENT_METHOD', payload: 'transfer' })
})

it('grid: flechas, Home y End mueven foco y selección (con vuelta)', () => {
  const dispatch = jest.fn()
  render(<PaymentMethods layout='grid' methods={methods} payId='cash' dispatch={dispatch} />)
  const cash = screen.getByRole('radio', { name: /Efectivo/ })
  fireEvent.keyDown(cash, { key: 'ArrowRight' })
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'PAYMENT_METHOD', payload: 'card' })
  expect(screen.getByRole('radio', { name: /Tarjeta/ })).toHaveFocus()
  fireEvent.keyDown(cash, { key: 'ArrowLeft' })
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'PAYMENT_METHOD', payload: 'transfer' })
  fireEvent.keyDown(cash, { key: 'End' })
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'PAYMENT_METHOD', payload: 'transfer' })
  fireEvent.keyDown(cash, { key: 'Home' })
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'PAYMENT_METHOD', payload: 'cash' })
})

it('carrusel por defecto: conserva botones con aria-pressed (compatibilidad)', () => {
  render(<PaymentMethods methods={methods} payId='cash' dispatch={jest.fn()} />)
  expect(screen.getByRole('button', { name: 'Pagar con Efectivo' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByRole('radiogroup')).toBeNull()
})

it.each(['grid', 'carousel'] as const)('%s: Nequi muestra su logotipo aunque tenga guardado el icono genérico', layout => {
  const { container } = render(<PaymentMethods layout={layout} methods={[{ id: 'nequi', name: 'Nequi', icon: 'IconWallet' }]} payId='' dispatch={jest.fn()} />)
  expect(container.querySelector('[data-icon="IconNequi"]')).toBeInTheDocument()
  expect(container.querySelector('[data-icon="IconWallet"]')).toBeNull()
  expect(screen.getByRole(layout === 'grid' ? 'radio' : 'button', { name: /Nequi/ })).toBeInTheDocument()
})
