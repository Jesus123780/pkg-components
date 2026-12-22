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

  it('defaults to the outlined appearance with a named icon', () => {
    render(<ContextualEmptyState icon='IconInfo' title='T' />)
    expect(screen.getByRole('status')).toHaveAttribute('data-appearance', 'outlined')
  })

  it('renders an icon element as given in the plain appearance', () => {
    render(<ContextualEmptyState appearance='plain' icon={<svg data-icon='custom' />} layout='stacked' title='Sin dispositivos' />)
    const root = screen.getByRole('status')
    expect(root).toHaveAttribute('data-appearance', 'plain')
    expect(root.querySelector('[data-icon="custom"]')).not.toBeNull()
  })

  it('bounds an illustration so it never overlaps the text', () => {
    const { container } = render(
      <ContextualEmptyState
        icon={<svg data-testid='art' height='96' viewBox='0 0 128 96' width='128' />}
        iconSize='illustration'
        title='Sin datos'
      />
    )
    const badge = container.querySelector('[data-size]')
    expect(badge).toHaveAttribute('data-size', 'illustration')
    expect(badge).toContainElement(screen.getByTestId('art'))
  })
})
