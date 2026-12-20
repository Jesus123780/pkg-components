import { fireEvent, render, screen } from '@testing-library/react'

import { ActionSummary } from './index'

it('distingue una acción de navegación de un filtro activo y anuncia el contador', () => {
  const onClick = jest.fn()
  render(<ActionSummary label='Resumen' title='Pendientes' description='Revisa las entregas.' icon='IconDelivery' actions={[
    { id: 'filter', label: 'Parciales', count: 2, pressed: true, onClick },
    { id: 'open', label: 'Ver orden', onClick }
  ]} />)
  expect(screen.getByRole('button', { name: '2 Parciales' }).getAttribute('aria-pressed')).toBe('true')
  const open = screen.getByRole('button', { name: 'Ver orden' })
  expect(open.hasAttribute('aria-pressed')).toBe(false)
  fireEvent.click(open)
  expect(onClick).toHaveBeenCalledTimes(1)
})
