import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { setNumberLocale } from '../../../utils/numberLocale'
import { AmountHighlight, formatHighlightAmount } from './index'

afterEach(() => { setNumberLocale('es-CO') })

const amountText = (): string => screen.getByRole('group').querySelector(':scope > p')?.textContent ?? ''

it('formatea el decimal exacto en es-CO con centavos visibles', () => {
  render(<AmountHighlight label='Total a devolver' amount='1234567.5' currency='COP' />)
  expect(screen.getByRole('group', { name: 'Total a devolver' })).toBeInTheDocument()
  expect(amountText()).toBe('$ 1.234.567,50')
  expect(formatHighlightAmount('8000', 'COP')).toBe('$ 8.000,00')
})

it('formatea en en-US sin perder precisión', () => {
  setNumberLocale('en-US')
  render(<AmountHighlight label='Refund total' amount='90071992547409.99' currency='USD' />)
  expect(amountText()).toBe('$90,071,992,547,409.99')
})

it('null o un valor no exacto muestran «—» con texto accesible y la explicación en caption', () => {
  const { rerender } = render(<AmountHighlight label='Total a devolver' amount={null} caption='Selecciona al menos un producto.' />)
  const group = screen.getByRole('group', { name: 'Total a devolver' })
  expect(amountText()).toBe('—Sin importe')
  expect(group).toHaveAccessibleDescription('Selecciona al menos un producto.')
  rerender(<AmountHighlight label='Total a devolver' amount='12,5' />)
  expect(amountText()).toBe('—Sin importe')
  expect(screen.getByRole('group')).not.toHaveAttribute('aria-describedby')
  expect(formatHighlightAmount(null)).toBeNull()
  expect(formatHighlightAmount('abc')).toBeNull()
})

it('aplica tono y tamaño, y por defecto es neutral y grande', () => {
  const { rerender } = render(<AmountHighlight label='Saldo' amount='0' />)
  expect(screen.getByRole('group')).toHaveAttribute('data-tone', 'neutral')
  expect(screen.getByRole('group')).toHaveAttribute('data-size', 'lg')
  expect(amountText()).toBe('$ 0,00')
  rerender(<AmountHighlight label='Saldo' amount='0' tone='caution' size='md' />)
  expect(screen.getByRole('group')).toHaveAttribute('data-tone', 'caution')
  expect(screen.getByRole('group')).toHaveAttribute('data-size', 'md')
})

it('renderiza el slot de estado y solo anuncia cambios cuando live está activo', () => {
  const { rerender } = render(<AmountHighlight label='Total' amount='10' status={<span>Pendiente de aprobación</span>} />)
  expect(screen.getByText('Pendiente de aprobación')).toBeVisible()
  const amount = (): Element | null => screen.getByRole('group').querySelector(':scope > p')
  expect(amount()).not.toHaveAttribute('aria-live')
  rerender(<AmountHighlight label='Total' amount='10' live />)
  expect(amount()).toHaveAttribute('aria-live', 'polite')
  expect(amount()).toHaveAttribute('aria-atomic', 'true')
})
