import '@testing-library/jest-dom'

import { render, screen } from '@testing-library/react'
import React from 'react'

import { AwesomeModal } from './index'

jest.mock('../index', () => ({
  Portal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}))

const noop = (): void => {}

describe('AwesomeModal: botones del pie', () => {
  it('confirmDisabled desactiva solo confirmar y deja cancelar activo', () => {
    render(<AwesomeModal btnCancel btnConfirm cancel='Cancelar' confirm='Guardar' confirmDisabled onConfirm={noop} onHide={noop} show>contenido</AwesomeModal>)
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled()
  })

  it('disabled conserva su comportamiento: desactiva ambos botones', () => {
    render(<AwesomeModal btnCancel btnConfirm cancel='Cancelar' confirm='Guardar' disabled onConfirm={noop} onHide={noop} show>contenido</AwesomeModal>)
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
  })
})
