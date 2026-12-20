import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ContextualEmptyState } from './index'

describe('ContextualEmptyState', () => {
  it('announces a neutral state as status and runs its actions', () => {
    const onClick = jest.fn()
    render(
      <ContextualEmptyState
        actions={[{ id: 'go', label: 'Registrar primera compra', onClick, variant: 'primary' }]}
        description='Sin facturas'
        icon='IconPurchaseTrend'
        reason='no-data'
        title='Aún no hay compras'
      />
    )
    const root = screen.getByRole('status')
    expect(root).toHaveAttribute('data-reason', 'no-data')
    expect(root).toHaveTextContent('Aún no hay compras')
    fireEvent.click(screen.getByRole('button', { name: 'Registrar primera compra' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('announces an error as alert and omits the actions block when empty', () => {
    const { container } = render(<ContextualEmptyState icon='IconChartAlert' title='Falló' tone='error' />)
    expect(screen.getByRole('alert')).toHaveAttribute('data-tone', 'error')
    expect(container.querySelectorAll('button')).toHaveLength(0)
  })

  it('respects disabled actions', () => {
    const onClick = jest.fn()
    render(<ContextualEmptyState actions={[{ id: 'x', label: 'Acción', onClick, disabled: true }]} icon='IconInfo' title='T' />)
    fireEvent.click(screen.getByRole('button', { name: 'Acción' }))
    expect(onClick).not.toHaveBeenCalled()
  })
})
