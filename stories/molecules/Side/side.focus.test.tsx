import '@testing-library/jest-dom'

import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { LateralModal } from './index'

jest.mock('./styles.module.css', () => ({}))
// Portal y transición reales: Portal pinta sus hijos un paso después y una simulación ocultaría que el foco no entra.
jest.mock('../../organisms', () => jest.requireActual('../../organisms/Portal'))

const Host = ({ open, autoFocus = false }: { open: boolean, autoFocus?: boolean }): React.ReactElement => (
  <>
    <button>Abrir</button>
    <LateralModal ariaLabel='Filtros' duration={0} handleClose={() => {}} open={open}>
      <button>Primero</button>
      <input aria-label='Último' autoFocus={autoFocus} />
    </LateralModal>
    <div id='portal' />
  </>
)

describe('LateralModal: foco', () => {
  beforeEach(() => { jest.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList) })
  afterEach(() => { jest.restoreAllMocks() })

  it('entra al panel, Tab no sale y al cerrar vuelve a quien lo abrió', () => {
    const { rerender } = render(<Host open={false} />)
    screen.getByRole('button', { name: 'Abrir' }).focus()
    rerender(<Host open />)
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toHaveFocus()

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Tab', shiftKey: true })
    expect(screen.getByLabelText('Último')).toHaveFocus()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'Primero' })).toHaveFocus()

    rerender(<Host open={false} />)
    expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus()
  })

  it('respeta un campo con autoFocus y también devuelve el foco', () => {
    const { rerender } = render(<Host autoFocus open={false} />)
    screen.getByRole('button', { name: 'Abrir' }).focus()
    rerender(<Host autoFocus open />)
    expect(screen.getByLabelText('Último')).toHaveFocus()
    rerender(<Host open={false} />)
    expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus()
  })
})
