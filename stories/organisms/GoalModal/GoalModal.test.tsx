import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { GoalModal } from './index'

describe('GoalModal', () => {
  it.each(['', '0'])('con meta «%s» no permite guardar ni con Enter', dailyGoal => {
    const save = jest.fn()
    render(<GoalModal dailyGoal={dailyGoal} isOpen upsertGoal={save} />)
    const input = screen.getByRole('textbox', { name: 'Meta de ventas' })
    expect(input).toHaveAccessibleDescription('Debe ser mayor que cero.')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(save).not.toHaveBeenCalled()
  })

  it('guarda el mismo valor con el botón y con Enter, y cierra', () => {
    const save = jest.fn()
    const close = jest.fn()
    render(<GoalModal dailyGoal='110000.5' isOpen setGoalOpen={close} upsertGoal={save} />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(save.mock.calls).toEqual([['110000.5'], ['110000.5']])
    expect(close).toHaveBeenCalledTimes(2)
  })

  it('informa el importe escrito y deja cancelar durante la carga', () => {
    const change = jest.fn()
    render(<GoalModal dailyGoal='' handleGoalChange={change} isOpen loading />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '5000' } })
    expect(change).toHaveBeenLastCalledWith('5000')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled()
  })
})
