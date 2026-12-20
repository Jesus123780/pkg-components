import { render, screen, within } from '@testing-library/react'
import React from 'react'

import { ActivityTimeline } from './index'

jest.mock('../../atoms/Icon', () => ({ Icon: ({ icon }: { icon: string }) => <svg data-icon={icon} /> }))

describe('ActivityTimeline', () => {
  it('pinta cada evento en orden con su icono, tono, detalle y acción', () => {
    render(<ActivityTimeline label='Movimientos' items={[
      { id: '1', icon: 'IconInventory', tone: 'success', title: 'Entrada', meta: 'Hoy', aside: '+10' },
      { id: '2', icon: 'IconArrowLeft', tone: 'refunded', title: 'Devolución', action: <a href='#k'>Ver kardex</a> }
    ]} />)
    const list = screen.getByRole('list', { name: 'Movimientos' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Entrada+10Hoy')
    expect(items[0].querySelector('[data-icon="IconInventory"]')).not.toBeNull()
    expect(within(items[1]).getByRole('link', { name: 'Ver kardex' })).toHaveAttribute('href', '#k')
  })

  it('densidad compacta: marca la lista y reduce el icono; por defecto no cambia', () => {
    const { rerender } = render(<ActivityTimeline density='compact' items={[{ id: '1', icon: 'IconInventory', tone: 'success', title: 'Entrada' }]} label='Movimientos' />)
    expect(screen.getByRole('list')).toHaveAttribute('data-density', 'compact')
    rerender(<ActivityTimeline items={[{ id: '1', icon: 'IconInventory', tone: 'success', title: 'Entrada' }]} label='Movimientos' />)
    expect(screen.getByRole('list')).toHaveAttribute('data-density', 'default')
  })
})
