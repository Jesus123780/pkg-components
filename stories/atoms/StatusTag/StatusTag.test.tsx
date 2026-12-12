import { render, screen } from '@testing-library/react'

import { StatusTag, type StatusTone } from './index'

const TONES: StatusTone[] = ['pending', 'progress', 'submitted', 'review', 'success', 'failed', 'expired', 'refunded']

describe('StatusTag', () => {
  it.each(TONES)('renders the %s tone with its label and icon', tone => {
    const { container } = render(<StatusTag tone={tone} label={`Estado ${tone}`} />)

    expect(screen.getByText(`Estado ${tone}`)).toBeTruthy()
    expect(container.querySelector(`[data-tone="${tone}"]`)).toBeTruthy()
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('can hide the icon', () => {
    const { container } = render(<StatusTag tone='success' label='Activa' hideIcon />)

    expect(container.querySelector('svg')).toBeNull()
  })
})
