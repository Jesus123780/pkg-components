import '@testing-library/jest-dom'

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'

import { NewSelect } from '../../molecules/Inputs/InputSelect.js/NewSelect'
import { LateralModal } from '../../molecules/Side'
import { AwesomeModal } from './index'

// LateralModal toma Portal del barrel de organisms (arrastra dependencias ESM): se sustituye por un contenedor simple.
jest.mock('../index', () => ({
  Portal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}))

const noop = (): void => {}
const modalProps = { footer: false, onConfirm: noop }
const escape = (): void => {
  fireEvent.keyDown(window, { key: 'Escape' })
  fireEvent.keyUp(window, { key: 'Escape' })
}
/** Lets a pending close (async guard + exit animation) settle. */
const settle = async (): Promise<void> => {
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 600)) })
}

describe('AwesomeModal: pila de overlays y Escape', () => {
  it('Escape con la lista de un NewSelect abierta solo cierra la lista; el siguiente cierra el modal', async () => {
    // jsdom no implementa scrollIntoView (la lista lleva la opción resaltada a la vista).
    Element.prototype.scrollIntoView = jest.fn()
    const onHide = jest.fn()
    render(
      <AwesomeModal {...modalProps} show title='Con lista' onHide={onHide} onCancel={noop}>
        <NewSelect ariaLabel='Impuesto' autoSelectDefault={false} getOptionLabel={(option: { id: string, name: string }) => option.name} getOptionValue={(option: { id: string, name: string }) => option.id} options={[{ id: 'a', name: 'Uno' }]} value='' />
      </AwesomeModal>
    )
    const combobox = screen.getByRole('combobox', { name: 'Impuesto' })
    fireEvent.click(combobox)
    fireEvent.keyDown(combobox, { key: 'ArrowDown' })
    await waitFor(() => expect(combobox).toHaveAttribute('aria-expanded', 'true'))
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(combobox, { key: 'Escape' })
    fireEvent.keyUp(window, { key: 'Escape' })
    await waitFor(() => expect(combobox).toHaveAttribute('aria-expanded', 'false'), { timeout: 2000 })
    expect(onHide).not.toHaveBeenCalled()
    escape()
    await waitFor(() => expect(onHide).toHaveBeenCalledTimes(1), { timeout: 2000 })
  })

  it('un solo modal se cierra con Escape', async () => {
    const onHide = jest.fn()
    render(<AwesomeModal {...modalProps} show title='Único' onHide={onHide} onCancel={noop}>contenido</AwesomeModal>)
    escape()
    await waitFor(() => expect(onHide).toHaveBeenCalledTimes(1), { timeout: 2000 })
  })

  it('con dos modales anidados Escape cierra solo el superior', async () => {
    const outerHide = jest.fn()
    const innerHide = jest.fn()
    const Nested = (): React.ReactElement => {
      const [inner, setInner] = React.useState(true)
      return (
        <AwesomeModal {...modalProps} show title='Exterior' onHide={outerHide} onCancel={noop}>
          <AwesomeModal {...modalProps} show={inner} title='Interior' onHide={() => { innerHide(); setInner(false) }} onCancel={noop}>
            contenido
          </AwesomeModal>
        </AwesomeModal>
      )
    }
    render(<Nested />)
    escape()
    await waitFor(() => expect(innerHide).toHaveBeenCalledTimes(1), { timeout: 2000 })
    await settle()
    expect(outerHide).not.toHaveBeenCalled()

    // Con el interior cerrado, el siguiente Escape cierra el exterior.
    escape()
    await waitFor(() => expect(outerHide).toHaveBeenCalledTimes(1), { timeout: 2000 })
  })

  it('con dos modales hermanos Escape cierra solo el último abierto', async () => {
    const firstHide = jest.fn()
    const secondHide = jest.fn()
    const Siblings = (): React.ReactElement => {
      const [second, setSecond] = React.useState(false)
      return (
        <>
          <button type='button' onClick={() => setSecond(true)}>abrir segundo</button>
          <AwesomeModal {...modalProps} show title='Primero' onHide={firstHide} onCancel={noop}>uno</AwesomeModal>
          <AwesomeModal {...modalProps} show={second} title='Segundo' onHide={secondHide} onCancel={noop}>dos</AwesomeModal>
        </>
      )
    }
    render(<Siblings />)
    fireEvent.click(screen.getByText('abrir segundo'))
    escape()
    await waitFor(() => expect(secondHide).toHaveBeenCalledTimes(1), { timeout: 2000 })
    await settle()
    expect(firstHide).not.toHaveBeenCalled()
  })

  it('un modal superior que no cierra con Escape protege al inferior', async () => {
    const outerHide = jest.fn()
    const innerHide = jest.fn()
    render(
      <AwesomeModal {...modalProps} show title='Exterior' onHide={outerHide} onCancel={noop}>
        <AwesomeModal {...modalProps} show keyboard={false} title='Interior' onHide={innerHide} onCancel={noop}>contenido</AwesomeModal>
      </AwesomeModal>
    )
    escape()
    await settle()
    expect(innerHide).not.toHaveBeenCalled()
    expect(outerHide).not.toHaveBeenCalled()
  })

  it('panel lateral sobre un modal: Escape cierra solo el panel', async () => {
    const modalHide = jest.fn()
    const panelClose = jest.fn()
    const Stack = (): React.ReactElement => {
      const [open, setOpen] = React.useState(false)
      return (
        <>
          <button type='button' onClick={() => setOpen(true)}>abrir panel</button>
          <AwesomeModal {...modalProps} show title='Modal' onHide={modalHide} onCancel={noop}>contenido</AwesomeModal>
          <LateralModal open={open} handleClose={() => { panelClose(); setOpen(false) }}>panel</LateralModal>
        </>
      )
    }
    render(<Stack />)
    fireEvent.click(screen.getByText('abrir panel'))
    await settle()
    escape()
    expect(panelClose).toHaveBeenCalledTimes(1)
    await settle()
    expect(modalHide).not.toHaveBeenCalled()
  })

  it('modal sobre un panel lateral: Escape cierra solo el modal', async () => {
    const modalHide = jest.fn()
    const panelClose = jest.fn()
    const Stack = (): React.ReactElement => {
      const [show, setShow] = React.useState(false)
      return (
        <>
          <button type='button' onClick={() => setShow(true)}>abrir modal</button>
          <LateralModal open handleClose={panelClose}>panel</LateralModal>
          <AwesomeModal {...modalProps} show={show} title='Modal' onHide={modalHide} onCancel={noop}>contenido</AwesomeModal>
        </>
      )
    }
    render(<Stack />)
    await settle()
    fireEvent.click(screen.getByText('abrir modal'))
    escape()
    await waitFor(() => expect(modalHide).toHaveBeenCalledTimes(1), { timeout: 2000 })
    expect(panelClose).not.toHaveBeenCalled()
  })
})
