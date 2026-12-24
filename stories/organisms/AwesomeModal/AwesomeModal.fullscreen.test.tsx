import '@testing-library/jest-dom'

import { render, screen } from '@testing-library/react'
import React from 'react'

import { AwesomeModal } from './index'

const noop = (): void => {}

describe('AwesomeModal: pantalla completa (opt-in)', () => {
  it('por defecto conserva su tamaño: sin clase de pantalla completa y con el alto recibido', () => {
    render(<AwesomeModal show title='Venta' footer={false} height='100vh' onConfirm={noop} onCancel={noop} onHide={noop}>contenido</AwesomeModal>)
    const dialog = screen.getByRole('dialog')
    expect(dialog.className).not.toContain('fullscreen')
    expect(dialog.style.height).toBe('100vh')
  })

  it('fullscreen deja el alto y el radio a la clase (alto dinámico del viewport)', () => {
    render(<AwesomeModal show fullscreen title='Venta' footer={false} height='100vh' borderRadius='0' onConfirm={noop} onCancel={noop} onHide={noop}>contenido</AwesomeModal>)
    const dialog = screen.getByRole('dialog')
    expect(dialog.className).toContain('fullscreen')
    expect(dialog.style.height).toBe('')
    expect(dialog.parentElement?.className).toContain('wrapper_fullscreen')
  })

  it('sin encabezado, el diálogo se nombra con su título', () => {
    render(<AwesomeModal show fullscreen header={false} title='Crea una venta' footer={false} onConfirm={noop} onCancel={noop} onHide={noop}>contenido</AwesomeModal>)
    expect(screen.getByRole('dialog', { name: 'Crea una venta' })).toBeInTheDocument()
  })

  it('sin encabezado ni título conserva el nombre genérico', () => {
    render(<AwesomeModal show header={false} footer={false} onConfirm={noop} onCancel={noop} onHide={noop}>contenido</AwesomeModal>)
    expect(screen.getByRole('dialog', { name: 'Ventana de diálogo' })).toBeInTheDocument()
  })
})

describe('AwesomeModal: subtítulo', () => {
  it('describe el diálogo sin cambiar su nombre', () => {
    render(<AwesomeModal show title='Hamburguesa' subtitle='Unidades en pedidos' footer={false} onConfirm={noop} onCancel={noop} onHide={noop}>contenido</AwesomeModal>)
    expect(screen.getByRole('dialog', { name: 'Hamburguesa' })).toHaveAccessibleDescription('Unidades en pedidos')
  })
})
