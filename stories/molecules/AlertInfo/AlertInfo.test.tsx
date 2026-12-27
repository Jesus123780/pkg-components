import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import React from 'react'

import { AlertInfo } from './index'

describe('AlertInfo', () => {
  it('announces itself as a whole by default, with a role that depends on the type', () => {
    const { rerender } = render(<AlertInfo message='Guardado' type='info' />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-atomic', 'true')
    rerender(<AlertInfo message='No se guardó' type='error' />)
    expect(screen.getByRole('alert')).toHaveAttribute('aria-atomic', 'true')
  })

  it('as a group is named by its title and is not a live region', () => {
    render(<AlertInfo actions={<button type='button'>Sí</button>} message='Responde' role='group' title='Una pregunta' type='warning' />)
    const group = screen.getByRole('group', { name: 'Una pregunta' })
    expect(group).not.toHaveAttribute('aria-atomic')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })
})
