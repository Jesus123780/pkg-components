import '@testing-library/jest-dom'

import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { OptionCards } from './index'

const options = [
  { value: 'A', title: 'Uno', description: 'Primera' },
  { value: 'B', title: 'Dos', disabled: true },
  { value: 'C', title: 'Tres' }
]

describe('OptionCards', () => {
  it('es un radiogroup con nombre, descripción y un solo tabulador', () => {
    render(<OptionCards hint='Ayuda' label='Pregunta' onChange={jest.fn()} options={options} value={null} />)
    expect(screen.getByRole('radiogroup', { name: 'Pregunta' })).toHaveAccessibleDescription('Ayuda')
    expect(screen.getByRole('radio', { name: 'Uno' })).toHaveAccessibleDescription('Primera')
    expect(screen.getAllByRole('radio').map(item => item.tabIndex)).toEqual([0, -1, -1])
  })

  it('el clic elige y volver a pulsar la marcada no avisa de nuevo', () => {
    const onChange = jest.fn()
    render(<OptionCards label='Pregunta' onChange={onChange} options={options} value='A' />)
    fireEvent.click(screen.getByRole('radio', { name: 'Uno' }))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('radio', { name: 'Tres' }))
    expect(onChange).toHaveBeenCalledWith('C')
  })

  it('las flechas saltan las deshabilitadas y dan la vuelta', () => {
    const onChange = jest.fn()
    render(<OptionCards label='Pregunta' onChange={onChange} options={options} value='A' />)
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Uno' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('C')
    expect(screen.getByRole('radio', { name: 'Tres' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Uno' }), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('C')
  })

  it('launch: botones que avanzan al pulsarlos y no con las flechas', () => {
    const onChange = jest.fn()
    render(<OptionCards label='Pregunta' onChange={onChange} options={options} value={null} variant='launch' />)
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Pregunta' })).toBeInTheDocument()
    const first = screen.getByRole('button', { name: 'Uno' })
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(first)
    expect(onChange).toHaveBeenCalledWith('A')
  })
})
