import React, { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { SearchBar } from './index'

describe('SearchBar', () => {
  it('controlado: refleja `value` y no cambia sin re-render del padre', () => {
    const handleChange = jest.fn()
    const { rerender } = render(<SearchBar value='abc' placeholder='Buscar' handleChange={handleChange} />)
    const input = screen.getByRole('textbox', { name: 'Buscar' })
    expect(input).toHaveValue('abc')
    fireEvent.change(input, { target: { value: 'abcd' } })
    expect(handleChange).toHaveBeenCalledWith('abcd', expect.anything())
    expect(input).toHaveValue('abc')
    rerender(<SearchBar value='xyz' placeholder='Buscar' handleChange={handleChange} />)
    expect(input).toHaveValue('xyz')
  })

  it('controlado: teclear no toca el estado interno (sin renders propios ni valor residual)', () => {
    const onRender = jest.fn()
    const { rerender } = render(<React.Profiler id='sb' onRender={onRender}><SearchBar value='abc' placeholder='Buscar' /></React.Profiler>)
    const input = screen.getByRole('textbox', { name: 'Buscar' })
    const renders = onRender.mock.calls.length
    fireEvent.change(input, { target: { value: 'abcd' } })
    expect(onRender).toHaveBeenCalledTimes(renders)
    // Al dejar de ser controlado parte de su estado interno, no de lo tecleado mientras lo era.
    rerender(<React.Profiler id='sb' onRender={onRender}><SearchBar placeholder='Buscar' /></React.Profiler>)
    expect(input).toHaveValue('')
  })

  it('controlado: al pasar a "" el padre puede limpiar aunque antes se escribiera', () => {
    const Parent = (): React.ReactElement => {
      const [q, setQ] = useState('')
      return <>
        <SearchBar value={q} placeholder='Buscar' handleChange={v => { setQ(v.toUpperCase()) }} />
        <button type='button' onClick={() => { setQ('') }}>limpiar</button>
      </>
    }
    render(<Parent />)
    const input = screen.getByRole('textbox', { name: 'Buscar' })
    fireEvent.change(input, { target: { value: 'ab' } })
    expect(input).toHaveValue('AB')
    fireEvent.click(screen.getByRole('button', { name: 'limpiar' }))
    expect(input).toHaveValue('')
  })

  it('no controlado: mantiene su propio estado y el submit entrega el valor actual', () => {
    const handleSubmit = jest.fn()
    render(<SearchBar placeholder='Buscar' handleSubmit={handleSubmit} />)
    const input = screen.getByRole('textbox', { name: 'Buscar' })
    fireEvent.change(input, { target: { value: 'pan' } })
    expect(input).toHaveValue('pan')
    fireEvent.submit(screen.getByRole('search'))
    expect(handleSubmit).toHaveBeenCalledWith('pan', expect.anything())
  })

  it('controlado: el submit entrega `value`, no lo tecleado sin aceptar', () => {
    const handleSubmit = jest.fn()
    render(<SearchBar value='T-1' placeholder='Buscar' handleSubmit={handleSubmit} />)
    const input = screen.getByRole('textbox', { name: 'Buscar' })
    fireEvent.change(input, { target: { value: 'T-2' } })
    fireEvent.submit(screen.getByRole('search'))
    expect(handleSubmit).toHaveBeenCalledWith('T-1', expect.anything())
  })

  it('inputId/formId/required/disabled llegan al DOM; el label externo nombra el input', () => {
    render(<>
      <label htmlFor='ref'>Referencia de venta</label>
      <SearchBar inputId='ref' formId='f1' placeholder='p. ej. T-1' required disabled />
    </>)
    const input = screen.getByLabelText('Referencia de venta')
    expect(input).toHaveAttribute('id', 'ref')
    expect(input).not.toHaveAttribute('aria-label')
    expect(input).toHaveAccessibleName('Referencia de venta')
    expect(input).toBeRequired()
    expect(input).toBeDisabled()
    expect(input.closest('form')).toHaveAttribute('id', 'f1')
  })

  it('ariaLabel explícito gana incluso con inputId; sin inputId el default es el placeholder', () => {
    const { unmount } = render(<SearchBar inputId='a' ariaLabel='Nombre propio' placeholder='Buscar' />)
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Nombre propio')
    unmount()
    render(<SearchBar placeholder='Buscar producto' />)
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-label', 'Buscar producto')
  })

  it('formAriaLabel nombra el landmark search; default compatible', () => {
    const { unmount } = render(<SearchBar formAriaLabel='Buscar venta' />)
    expect(screen.getByRole('search', { name: 'Buscar venta' })).toBeInTheDocument()
    unmount()
    render(<SearchBar />)
    expect(screen.getByRole('search', { name: 'search form' })).toBeInTheDocument()
  })
})

describe('SearchBar: carga', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers() })

  it('muestra el indicador solo si la consulta dura, sin bloquear el campo', () => {
    const { rerender } = render(<SearchBar loading placeholder='Buscar' />)
    expect(screen.queryByRole('img', { name: 'Buscando' })).toBeNull()
    act(() => { jest.advanceTimersByTime(150) })
    expect(screen.getByRole('img', { name: 'Buscando' })).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeEnabled()
    expect(screen.getByRole('search')).toHaveAttribute('aria-busy', 'true')
    rerender(<SearchBar loading={false} placeholder='Buscar' />)
    expect(screen.queryByRole('img', { name: 'Buscando' })).toBeNull()
  })

  it('una consulta instantánea no parpadea', () => {
    const { rerender } = render(<SearchBar loading placeholder='Buscar' />)
    act(() => { jest.advanceTimersByTime(100) })
    rerender(<SearchBar loading={false} placeholder='Buscar' />)
    act(() => { jest.advanceTimersByTime(500) })
    expect(screen.queryByRole('img', { name: 'Buscando' })).toBeNull()
  })

  it('sin `loading`, gira mientras se escribe y para tras la pausa, sin anunciarse', () => {
    const { container } = render(<SearchBar placeholder='Buscar' />)
    const spinner = (): Element | null => container.querySelector('[aria-label="Buscando"]')
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'p' } })
    act(() => { jest.advanceTimersByTime(300) })
    expect(spinner()).toHaveAttribute('aria-hidden', 'true')
    fireEvent.change(input, { target: { value: 'pa' } })
    act(() => { jest.advanceTimersByTime(400) })
    expect(spinner()).not.toBeNull()
    act(() => { jest.advanceTimersByTime(100) })
    expect(spinner()).toBeNull()
  })

  it('ni el valor inicial ni vaciar el campo muestran el indicador', () => {
    const { container, rerender } = render(<SearchBar value='pan' placeholder='Buscar' />)
    act(() => { jest.advanceTimersByTime(200) })
    expect(container.querySelector('[aria-label="Buscando"]')).toBeNull()
    rerender(<SearchBar value='' placeholder='Buscar' />)
    act(() => { jest.advanceTimersByTime(200) })
    expect(container.querySelector('[aria-label="Buscando"]')).toBeNull()
  })
})
