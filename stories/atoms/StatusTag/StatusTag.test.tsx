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

  it('renders one decorative catalog icon and respects hideIcon', () => {
    const { container, rerender } = render(<StatusTag tone='review' label='Parcial' icon='IconPartialReceipt' />)
    expect(container.querySelectorAll('svg')).toHaveLength(1)
    expect(container.querySelector('[aria-hidden="true"] svg circle')).toBeTruthy()
    rerender(<StatusTag tone='review' label='Parcial' icon='IconPartialReceipt' hideIcon />)
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.getByText('Parcial')).toBeTruthy()
  })

  it('can hide the icon', () => {
    const { container } = render(<StatusTag tone='success' label='Activa' hideIcon />)

    expect(container.querySelector('svg')).toBeNull()
  })
})
