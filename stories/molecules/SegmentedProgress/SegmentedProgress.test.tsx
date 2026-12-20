import { render, screen } from '@testing-library/react'
import React from 'react'

import { SegmentedProgress } from './index'

describe('SegmentedProgress', () => {
  it('reparte el ancho por segmento, omite los de valor 0 y resume para lectores de pantalla', () => {
    render(<SegmentedProgress label='Unidades' segments={[
      { id: 'a', label: 'Facturadas', value: 6, tone: 'success' },
      { id: 'b', label: 'Devueltas', value: 0, tone: 'refunded' },
      { id: 'c', label: 'Por facturar', value: 2, tone: 'review', display: '2 u.' }
    ]} />)
    const bar = screen.getByRole('img')
    expect(bar).toHaveAccessibleName('Unidades. Facturadas: 6, Devueltas: 0, Por facturar: 2 u.')
    const segments = bar.querySelectorAll('[data-tone]')
    expect(segments).toHaveLength(2)
    expect(segments[0]).toHaveStyle({ width: '75%' })
    expect(segments[1]).toHaveStyle({ width: '25%' })
    expect(screen.getByText('Devueltas')).toBeInTheDocument()
  })

  it('con total mayor deja espacio vacío y tolera valores inválidos', () => {
    render(<SegmentedProgress hideLegend label='Recibido' total={20} segments={[
      { id: 'a', label: 'Recibidas', value: 5, tone: 'success' },
      { id: 'b', label: 'Error', value: Number.NaN, tone: 'failed' }
    ]} />)
    const segments = screen.getByRole('img').querySelectorAll('[data-tone]')
    expect(segments).toHaveLength(1)
    expect(segments[0]).toHaveStyle({ width: '25%' })
    expect(screen.queryByText('Recibidas')).not.toBeInTheDocument()
  })
})
