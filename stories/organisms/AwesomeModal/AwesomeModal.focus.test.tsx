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
})
