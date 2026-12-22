import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { CollapsibleSection } from './index'

describe('CollapsibleSection', () => {
  it('starts collapsed, shows the summary and expands on click', () => {
    render(<CollapsibleSection title='Códigos' summary='Automáticos'>contenido</CollapsibleSection>)
    const toggle = screen.getByRole('button', { name: /Códigos/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Automáticos')).toHaveAttribute('aria-hidden', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Automáticos')).toHaveAttribute('aria-hidden', 'true')
  })

  it('labels the region with the title and links it to the toggle', () => {
    render(<CollapsibleSection title='Tag' defaultOpen>contenido</CollapsibleSection>)
    const region = screen.getByRole('region', { name: 'Tag' })
    const toggle = screen.getByRole('button', { name: /Tag/ })
    expect(region.querySelector(`#${CSS.escape(toggle.getAttribute('aria-controls') ?? '')}`)).not.toBeNull()
  })

  it('is controllable and keeps actions outside the toggle', () => {
    const onOpenChange = jest.fn()
    render(
      <CollapsibleSection title='Inventario' open={false} onOpenChange={onOpenChange} actions={<input type='checkbox' aria-label='Activar' />}>
        contenido
      </CollapsibleSection>
    )
    fireEvent.click(screen.getByRole('checkbox', { name: 'Activar' }))
    expect(onOpenChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /Inventario/ }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button', { name: /Inventario/ })).toHaveAttribute('aria-expanded', 'false')
  })

  it('plain appearance with a custom icon node', () => {
    const { container } = render(
      <CollapsibleSection appearance='plain' icon={<svg data-testid='own-icon' />} title='Chrome en macOS'>
        <p>Detalles</p>
      </CollapsibleSection>
    )
    expect(container.querySelector('section')).toHaveAttribute('data-appearance', 'plain')
    expect(screen.getByTestId('own-icon')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Chrome en macOS' })).toBeInTheDocument()
  })
})
