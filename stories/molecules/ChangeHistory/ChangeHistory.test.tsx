import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { ChangeHistory } from './index'

describe('ChangeHistory', () => {
  it('shows the empty message', () => {
    render(<ChangeHistory entries={[]} />)
    expect(screen.getByText('Aún no hay cambios registrados.')).toBeInTheDocument()
  })

  it('announces the initial load and respects the custom title and empty message', () => {
    const props = { title: 'Ajustes de caja', entries: [], emptyMessage: 'Sin cambios en caja' }
    const { rerender } = render(<ChangeHistory {...props} loading />)
    expect(screen.getByRole('region', { name: props.title })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    expect(screen.queryByText(props.emptyMessage)).not.toBeInTheDocument()

    rerender(<ChangeHistory {...props} />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText(props.emptyMessage)).toBeInTheDocument()
  })

  it('renders from → to for updates and the reset copy', () => {
    render(
      <ChangeHistory
        entries={[
          { id: '1', label: 'Impuesto', kind: 'updated', from: '0 %', to: '19 %', at: '2026-11-29T10:00:00Z' },
          { id: '2', label: 'Pie de ticket', kind: 'reset', to: '—', at: '2026-11-29T11:00:00Z' }
        ]}
        formatDate={() => 'hoy'}
      />
    )
    expect(screen.getByText('0 %').tagName).toBe('DEL')
    expect(screen.getByText('19 %').tagName).toBe('INS')
    expect(screen.getAllByText('hoy')[0]).toHaveAttribute('datetime', '2026-11-29T10:00:00Z')
    expect(screen.getByText('al valor predeterminado')).toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
  })

  it('keeps existing rows mounted during a refresh and when a new event is prepended', () => {
    const previous = { id: '1', label: 'Pie de ticket', group: 'Recibos e impresión', kind: 'created' as const, to: 'Gracias', at: '2026-11-29T10:00:00Z' }
    const latest = { id: '2', label: 'Moneda', kind: 'updated' as const, from: 'COP', to: 'USD', at: '2026-11-29T11:00:00Z' }
    const { rerender } = render(<ChangeHistory entries={[previous]} />)
    const row = screen.getByRole('listitem')
    expect(row).toHaveTextContent('Recibos e impresión')
    expect(row).toHaveTextContent('Configurado Gracias')

    rerender(<ChangeHistory entries={[previous]} loading />)
    expect(screen.getByRole('list')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('listitem')).toBe(row)

    rerender(<ChangeHistory entries={[latest, { ...previous }]} />)
    expect(screen.getAllByRole('listitem')[1]).toBe(row)
    expect(screen.getByRole('list')).toHaveAttribute('aria-busy', 'false')
  })

  it('omits the arrow when either value is missing', () => {
    render(
      <ChangeHistory entries={[
        { id: '1', label: 'Impuesto', kind: 'updated', from: '0 %', at: '2026-11-29T10:00:00Z' },
        { id: '2', label: 'Moneda', kind: 'updated', to: 'COP', at: '2026-11-29T11:00:00Z' }
      ]} />
    )
    expect(screen.queryByText('→')).not.toBeInTheDocument()
    expect(screen.getByText('0 %')).toBeInTheDocument()
    expect(screen.getByText('COP')).toBeInTheDocument()
  })
})
