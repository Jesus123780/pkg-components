import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { StatusBadge } from './index'

describe('StatusBadge', () => {
  test('renders approved label', () => {
    render(<StatusBadge id="1" status="approved" />)
    expect(screen.getByText('Approved')).toBeInTheDocument()
  })

  test('renders custom label', () => {
    render(<StatusBadge id="2" status="approved" label="Paid" />)
    expect(screen.getByText('Paid')).toBeInTheDocument()
  })

  test('fallback for unknown status', () => {
    render(<StatusBadge id="3" status="weird" />)
    expect(screen.getByText('weird')).toBeInTheDocument()
  })

  test('renders without id, reports it and keeps a stable test id', () => {
    const onInvalid = jest.fn()
    const { container, rerender } = render(<StatusBadge status="approved" onInvalid={onInvalid} />)
    expect(screen.getByText('Approved')).toBeInTheDocument()
    expect(onInvalid).toHaveBeenCalledWith('missing-id')
    const firstId = container.firstElementChild?.getAttribute('data-testid')
    rerender(<StatusBadge status="approved" onInvalid={onInvalid} />)
    expect(container.firstElementChild?.getAttribute('data-testid')).toBe(firstId)
  })

  test('shows Invalid when there is no status at all', () => {
    const onInvalid = jest.fn()
    // @ts-expect-error testing invalid
    render(<StatusBadge onInvalid={onInvalid} />)
    expect(screen.getByText('Invalid')).toBeInTheDocument()
    expect(onInvalid).toHaveBeenCalledWith('missing-status-and-statusOrder')
  })
})
