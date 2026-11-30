import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { ChangeHistory } from './index'

describe('ChangeHistory', () => {
  it('shows the empty message', () => {
    render(<ChangeHistory entries={[]} />)
    expect(screen.getByText('Aún no hay cambios registrados.')).toBeInTheDocument()
  })

  it('renders from → to for updates and the reset copy', () => {
    render(
      <ChangeHistory
        entries={[
          { id: '1', label: 'Impuesto', kind: 'updated', from: '0 %', to: '19 %', at: '2026-11-29T10:00:00Z' },
          { id: '2', label: 'Pie de ticket', kind: 'reset', at: '2026-11-29T11:00:00Z' }
        ]}
        formatDate={() => 'hoy'}
      />
    )
    expect(screen.getByText('0 %').tagName).toBe('DEL')
    expect(screen.getByText('19 %').tagName).toBe('INS')
    expect(screen.getByText('al valor predeterminado')).toBeInTheDocument()
  })
})
