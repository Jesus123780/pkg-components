import React, { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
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
