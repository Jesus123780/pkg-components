import React, { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { AwesomeModal } from '../../../organisms/AwesomeModal'
import { InputQuery } from './index'

const Harness = ({ loading }: { loading?: boolean }): React.ReactElement => {
  const [search, setSearch] = useState('')
  return <InputQuery dataForm={{ search }} handleChange={event => { setSearch(event.target.value) }} loading={loading} placeholder='Buscar' />
}

describe('InputQuery: carga', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers() })

  it('gira al escribir, sigue durante la consulta y para al terminar', () => {
    const { container, rerender } = render(<Harness />)
    const spinner = (): Element | null => container.querySelector('[aria-label="Buscando"]')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'pan' } })
    act(() => { jest.advanceTimersByTime(150) })
    expect(spinner()).toHaveAttribute('aria-hidden', 'true')
    rerender(<Harness loading />)
    act(() => { jest.advanceTimersByTime(600) })
    expect(screen.getByRole('status', { name: 'Buscando' })).toBeInTheDocument()
    rerender(<Harness loading={false} />)
    expect(spinner()).toBeNull()
  })
})

describe('InputQuery: borrar', () => {
  it('solo aparece con texto, borra y devuelve el foco al campo', () => {
    const Clearable = (): React.ReactElement => {
      const [search, setSearch] = useState('')
      return <InputQuery dataForm={{ search }} handleChange={event => { setSearch(event.target.value) }} onClear={() => { setSearch('') }} placeholder='Buscar' />
    }
    render(<Clearable />)
    expect(screen.queryByRole('button', { name: 'Limpiar búsqueda' })).toBeNull()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'pan' } })
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }))
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(screen.getByRole('textbox')).toHaveFocus()
  })
})

describe('InputQuery: Escape', () => {
  const press = (): void => {
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
    fireEvent.keyUp(screen.getByRole('textbox'), { key: 'Escape' })
  }
  const InModal = ({ clearable, onHide }: { clearable: boolean, onHide: () => void }): React.ReactElement => {
    const [search, setSearch] = useState('pan')
    return (
      <AwesomeModal footer={false} onHide={onHide} show timeOut={0} title='Categorías'>
        <InputQuery dataForm={{ search }} handleChange={event => { setSearch(event.target.value) }} onClear={clearable ? () => { setSearch('') } : undefined} placeholder='Buscar' />
      </AwesomeModal>
    )
  }

  it('con texto borra sin cerrar el modal que lo contiene; vacío, el siguiente lo cierra', async () => {
    const onHide = jest.fn()
    render(<InModal clearable onHide={onHide} />)
    press()
    expect(screen.getByRole('textbox')).toHaveValue('')
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 150)) })
    expect(onHide).not.toHaveBeenCalled()
    press()
    await waitFor(() => { expect(onHide).toHaveBeenCalledTimes(1) })
  })

  it('sin onClear no atiende la tecla', async () => {
    const onHide = jest.fn()
    render(<InModal clearable={false} onHide={onHide} />)
    press()
    await waitFor(() => { expect(onHide).toHaveBeenCalledTimes(1) })
  })

  it('respeta a quien ya atendió la tecla y sigue avisando del resto', () => {
    const onClear = jest.fn()
    const onKeyDown = jest.fn((event: React.KeyboardEvent) => { event.preventDefault() })
    render(<InputQuery dataForm={{ search: 'pan' }} handleChange={() => {}} onClear={onClear} onKeyDown={onKeyDown} placeholder='Buscar' />)
    press()
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(onKeyDown).toHaveBeenCalledTimes(2)
    expect(onClear).not.toHaveBeenCalled()
  })
})
