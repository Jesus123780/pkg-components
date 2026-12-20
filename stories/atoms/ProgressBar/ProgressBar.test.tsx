import { render, screen } from '@testing-library/react'
import React from 'react'
import { ProgressBar } from './index'

describe('ProgressBar', () => {
  it('renders an accessible progress bar with its width', () => {
    render(<ProgressBar progress={50} />)
    const bar = screen.getByRole('progressbar', { name: 'Progreso' })
    expect(bar).toHaveAttribute('aria-valuenow', '50')
    expect(bar).toHaveStyle({ width: '50%' })
  })

  it('clamps values outside 0-100', () => {
    const { rerender } = render(<ProgressBar progress={140} />)
    expect(screen.getByTestId('progress-bar')).toHaveStyle({ width: '100%' })
    rerender(<ProgressBar progress={-5} />)
    expect(screen.getByTestId('progress-bar')).toHaveStyle({ width: '0%' })
    rerender(<ProgressBar progress={Number.NaN} />)
    expect(screen.getByTestId('progress-bar')).toHaveAttribute('aria-valuenow', '0')
  })

  it('keeps fractional progress below completion for assistive technology', () => {
    render(<ProgressBar progress={99.9} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '99.9')
  })

  it('hides itself from assistive tech when hidden', () => {
    render(<ProgressBar progress={100} hidden />)
    expect(screen.getByTestId('progress-bar')).toHaveAttribute('aria-hidden', 'true')
  })
})
