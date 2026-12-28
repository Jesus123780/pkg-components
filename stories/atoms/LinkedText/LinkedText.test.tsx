import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import React from 'react'

import { LinkedText } from './index'

describe('LinkedText', () => {
  it('convierte en enlace la parte indicada y conserva el resto', () => {
    const { container } = render(<LinkedText text='Para anularla usa «Cancelar venta».' link={{ text: 'Cancelar venta', href: '/cancelar?sale=T-1' }} />)
    expect(screen.getByRole('link', { name: 'Cancelar venta' })).toHaveAttribute('href', '/cancelar?sale=T-1')
    expect(container).toHaveTextContent('Para anularla usa «Cancelar venta».')
  })

  it('si el texto no aparece en el mensaje, agrega el enlace al final', () => {
    const { container } = render(<LinkedText text='Pedido guardado.' link={{ text: 'Ver pedido', href: 'https://ejemplo.test/1' }} />)
    expect(container).toHaveTextContent('Pedido guardado. Ver pedido')
    expect(screen.getByRole('link', { name: 'Ver pedido' })).toBeInTheDocument()
  })

  it.each(['javascript:alert(1)', '//otro.test', '/\\otro.test', 'data:text/html,x', ''])('no enlaza a %s', href => {
    const { container } = render(<LinkedText text='Abre esto' link={{ text: 'esto', href }} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(container).toHaveTextContent('Abre esto')
  })
})
