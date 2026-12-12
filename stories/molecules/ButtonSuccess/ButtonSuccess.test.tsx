import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ButtonSuccess } from './index'

const progressOf = (): string => screen.getByRole('button').style.getPropertyValue('--button-progress')

it('por defecto conserva el progreso por fase (compatibilidad)', () => {
  render(<ButtonSuccess phase='processing' />)
  expect(progressOf()).toBe('65%')
  expect(screen.getByRole('button')).not.toHaveAttribute('data-indeterminate')
})

it('indeterminate sin progreso real: no simula porcentaje', () => {
  render(<ButtonSuccess phase='processing' indeterminate labels={{ processing: 'Registrando venta…' }} />)
  const button = screen.getByRole('button', { name: 'Registrando venta…' })
  expect(button).toHaveAttribute('data-indeterminate', 'true')
  expect(button).toHaveAttribute('aria-busy', 'true')
  expect(button).toBeDisabled()
})

it('indeterminate con progreso real: usa el progreso real', () => {
  render(<ButtonSuccess phase='processing' indeterminate progress={40} />)
  expect(progressOf()).toBe('40%')
  expect(screen.getByRole('button')).not.toHaveAttribute('data-indeterminate')
})

it('success solo por fase explícita: relleno completo y sin modo indeterminado', () => {
  render(<ButtonSuccess phase='success' indeterminate />)
  expect(progressOf()).toBe('100%')
  expect(screen.getByRole('button')).not.toHaveAttribute('data-indeterminate')
})

it('idle indeterminate: botón usable sin relleno', () => {
  render(<ButtonSuccess indeterminate text='Registrar venta' />)
  expect(screen.getByRole('button', { name: 'Registrar venta' })).toBeEnabled()
  expect(progressOf()).toBe('0%')
})
