import { render, screen } from '@testing-library/react'
import React from 'react'

import { ProgressMeter } from './index'

describe('ProgressMeter', () => {
  it('trunca el porcentaje y expone valor y texto accesibles', () => {
    render(<ProgressMeter caption='999 de 1.000' label='Facturación' max={1000} value={999} />)
    const bar = screen.getByRole('progressbar', { name: 'Facturación' })
    expect(bar).toHaveAttribute('aria-valuenow', '99')
    expect(bar).toHaveAttribute('aria-valuetext', '99 %: 999 de 1.000')
    expect(screen.getByText('99 %')).toBeInTheDocument()
    expect(bar.querySelector('[data-tone]')).toHaveAttribute('data-tone', 'neutral')
  })

  it('sin avance no pinta relleno; completo usa el tono de cierre', () => {
    const { rerender } = render(<ProgressMeter label='Facturación' max={10} value={0} />)
    expect(screen.getByRole('progressbar').querySelector('[data-tone]')).toBeNull()
    rerender(<ProgressMeter label='Facturación' max={10} value={12} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByRole('progressbar').querySelector('[data-tone]')).toHaveAttribute('data-tone', 'success')
  })

  it('meta 0: sin porcentaje y con contenido lateral propio', () => {
    render(<ProgressMeter aside='Sin unidades facturables' label='Facturación' max={0} value={0} />)
    expect(screen.getByText('Sin unidades facturables')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })
})
