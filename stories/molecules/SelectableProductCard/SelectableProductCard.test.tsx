import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ProductThumbnail, SelectableProductCard } from './index'

describe('SelectableProductCard', () => {
  it('es un checkbox con nombre accesible que alterna al hacer clic', () => {
    const onToggle = jest.fn()
    const { rerender } = render(<SelectableProductCard name='Arroz 500 g' onToggle={onToggle} selected={false} />)
    const card = screen.getByRole('checkbox', { name: /Arroz 500 g/ })
    expect(card).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(card)
    expect(onToggle).toHaveBeenCalledTimes(1)
    rerender(<SelectableProductCard name='Arroz 500 g' onToggle={onToggle} selected />)
    expect(card).toHaveAttribute('aria-checked', 'true')
  })

  it('deshabilitado sigue enfocable, muestra el motivo y no alterna', () => {
    const onToggle = jest.fn()
    render(<SelectableProductCard disabled name='Sal' onToggle={onToggle} selected={false} status={{ label: 'Ya agregado' }} />)
    const card = screen.getByRole('checkbox', { name: /Sal/ })
    expect(card).toHaveAttribute('aria-disabled', 'true')
    expect(card).not.toBeDisabled()
    card.focus()
    expect(card).toHaveFocus()
    expect(screen.getByText('Ya agregado')).toBeInTheDocument()
    fireEvent.click(card)
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('omite detalles vacíos y muestra los demás', () => {
    render(<SelectableProductCard details={[{ label: '' }, { icon: 'IconTag', label: 'SKU A-1' }]} name='Café' selected={false} />)
    expect(screen.getByText('SKU A-1')).toBeInTheDocument()
  })

  it('miniatura: usa la imagen y vuelve al icono si falla o no existe', () => {
    const { container, rerender } = render(<ProductThumbnail src='/api/images/a.webp' />)
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('loading', 'lazy')
    if (img == null) throw new Error('miniatura sin imagen')
    fireEvent.error(img)
    expect(container.querySelector('img')).toBeNull()
    rerender(<ProductThumbnail src={null} />)
    expect(container.querySelector('svg')).not.toBeNull()
  })
})
