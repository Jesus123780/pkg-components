import React from 'react'
import { render, screen } from '@testing-library/react'
import { BootLoader } from './index'

describe('BootLoader', () => {
  it('anuncia estado ocupado con el texto visible', () => {
    render(<BootLoader label='Iniciando' />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(status).toHaveTextContent('Iniciando')
  })

  it('sin texto anuncia «Cargando» solo para lectores de pantalla', () => {
    render(<BootLoader />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
  })

  it('al salir deja de estar ocupado y se oculta a tecnologías de asistencia', () => {
    render(<BootLoader exiting label='Iniciando' />)
    const root = screen.getByTestId('boot-loader')
    expect(root).toHaveAttribute('aria-busy', 'false')
    expect(root).toHaveAttribute('aria-hidden', 'true')
  })

  it('omite los puntos cuando showDots es false', () => {
    const { container } = render(<BootLoader label='Iniciando' showDots={false} />)
    expect(container.querySelectorAll('[aria-hidden="true"] > span')).toHaveLength(1)
  })
})
