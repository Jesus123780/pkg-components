import '@testing-library/jest-dom'

import { render, screen, waitFor } from '@testing-library/react'
import React from 'react'

import { AwesomeModal } from './index'

jest.mock('../index', () => ({
  Portal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}))

const noop = (): void => {}
const modalProps = { footer: false, onConfirm: noop, onCancel: noop, onHide: noop, show: true }
const nextFrame = async (): Promise<void> => { await new Promise(resolve => requestAnimationFrame(() => resolve(undefined))) }

describe('AwesomeModal: foco inicial', () => {
  it('conserva el foco de un campo con autoFocus', async () => {
    render(
      <AwesomeModal {...modalProps} title='Con campo'>
        <input aria-label='Nombre' autoFocus />
      </AwesomeModal>
    )
    await nextFrame()
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveFocus())
  })

  it('sin foco previo, enfoca el primer elemento enfocable', async () => {
    render(
      <AwesomeModal {...modalProps} header title='Sin autoFocus'>
        <input aria-label='Nombre' />
      </AwesomeModal>
    )
    await nextFrame()
    await waitFor(() => expect(document.activeElement).not.toBe(document.body))
    expect(screen.getByRole('textbox', { name: 'Nombre' })).not.toHaveFocus()
  })

  it.each([false, true])('al cerrar devuelve el foco a quien lo abrió aunque el contenido use autoFocus (montado ya visible: %s)', async mountedOpen => {
    const Host = ({ open }: { open: boolean }): React.ReactElement => (
      <>
        <button>Abrir</button>
        {(open || !mountedOpen || screen.queryByRole('textbox') !== null) && (
          <AwesomeModal {...modalProps} show={open} timeOut={0} title='Con campo'>
            <input aria-label='Nombre' autoFocus />
          </AwesomeModal>
        )}
      </>
    )
    const { rerender } = render(<Host open={false} />)
    screen.getByRole('button', { name: 'Abrir' }).focus()
    rerender(<Host open />)
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveFocus())
    await nextFrame()
    rerender(<Host open={false} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus())
  })

  it('reabierto antes de devolver el foco, sigue recordando a quien lo abrió', async () => {
    const frames: FrameRequestCallback[] = []
    const Host = ({ open }: { open: boolean }): React.ReactElement => (
      <>
        <button>Abrir</button>
        <AwesomeModal {...modalProps} show={open} timeOut={0} title='Con campo'>
          <input aria-label='Nombre' autoFocus />
        </AwesomeModal>
      </>
    )
    const { rerender } = render(<Host open={false} />)
    screen.getByRole('button', { name: 'Abrir' }).focus()
    rerender(<Host open />)
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveFocus())
    await nextFrame()
    // Los cuadros quedan en espera: el modal ya se desmontó y el foco todavía no volvió.
    const paused = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback))
    rerender(<Host open={false} />)
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
    expect(document.body).toHaveFocus()
    rerender(<Host open />)
    paused.mockRestore()
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveFocus())
    rerender(<Host open={false} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus())
  })
})
