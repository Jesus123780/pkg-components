import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { SegmentedControl } from './index'

const OPTIONS = [
  { value: 'a', label: 'Uno' },
  { value: 'b', label: 'Dos' },
  { value: 'c', label: 'Tres' }
] as const

describe('SegmentedControl', () => {
  it('marca la opción del valor y deja solo esa en el orden de tabulación', () => {
    render(<SegmentedControl ariaLabel='Grupo' onChange={() => {}} options={OPTIONS} value='b' />)
    expect(screen.getByRole('radiogroup', { name: 'Grupo' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Dos' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Dos' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('radio', { name: 'Uno' })).toHaveAttribute('tabindex', '-1')
  })

  it('sin valor marcado, la primera opción recibe el foco y el id', () => {
    render(<SegmentedControl ariaLabel='Grupo' id='grp' onChange={() => {}} options={OPTIONS} value={null} />)
    expect(screen.getByRole('radio', { name: 'Uno' })).toHaveAttribute('id', 'grp')
    expect(screen.getAllByRole('radio').every(radio => radio.getAttribute('aria-checked') === 'false')).toBe(true)
  })

  it('elige con clic y no repite el cambio sobre la opción marcada', () => {
    const onChange = jest.fn()
    render(<SegmentedControl ariaLabel='Grupo' onChange={onChange} options={OPTIONS} value='a' />)
    fireEvent.click(screen.getByRole('radio', { name: 'Uno' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Tres' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('c')
  })

  it('las flechas eligen y mueven el foco de forma circular', () => {
    const onChange = jest.fn()
    render(<SegmentedControl ariaLabel='Grupo' onChange={onChange} options={OPTIONS} value='a' />)
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Uno' }), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('c')
    expect(screen.getByRole('radio', { name: 'Tres' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Tres' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('a')
  })
})
