import React from 'react'
import '@testing-library/jest-dom'
import { render, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AmountInput } from '../index'
import { setNumberLocale } from '../../../../../../utils/numberLocale'

// Estas specs vienen de react-currency-input-field y asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

const id = 'validationCustom01'

describe('<AmountInput/> negative value', () => {
  const onValueChangeSpy = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should handle negative value input', async () => {
    render(
      <AmountInput
        id={id}
        prefix="$"
        onValueChange={onValueChangeSpy}
        decimalScale={2}
        defaultValue={123}
      />
    )

    expect(screen.getByRole('textbox')).toHaveValue('$123.00')

    await userEvent.clear(screen.getByRole('textbox'))
    await userEvent.type(screen.getByRole('textbox'), '-1234')
    expect(onValueChangeSpy).toHaveBeenLastCalledWith(-1234, undefined, {
      float: -1234,
      formatted: '-$1,234',
      value: '-1234',
    })

    expect(screen.getByRole('textbox')).toHaveValue('-$1,234')
  })

  it('should call onValueChange with undefined and keep "-" sign as state value', async () => {
    render(
      <AmountInput
        id={id}
        prefix="$"
        onValueChange={onValueChangeSpy}
        decimalScale={2}
        defaultValue={123}
      />
    )

    expect(screen.getByRole('textbox')).toHaveValue('$123.00')

    await userEvent.clear(screen.getByRole('textbox'))
    await userEvent.type(screen.getByRole('textbox'), '-')
    expect(onValueChangeSpy).toHaveBeenLastCalledWith(undefined, undefined, {
      float: null,
      formatted: '',
      value: '',
    })

    expect(screen.getByRole('textbox')).toHaveValue('-')
  })

  it('should not call onBlur if only negative sign and clears value', async () => {
    render(
      <AmountInput
        id={id}
        prefix="$"
        onValueChange={onValueChangeSpy}
        decimalScale={2}
        defaultValue={123}
      />
    )

    expect(screen.getByRole('textbox')).toHaveValue('$123.00')

    await userEvent.type(
      screen.getByRole('textbox'),
      '{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}-'
    )
    expect(screen.getByRole('textbox')).toHaveValue('-')
    expect(onValueChangeSpy).toHaveBeenCalledTimes(7)
    expect(onValueChangeSpy).toHaveBeenLastCalledWith(undefined, undefined, {
      float: null,
      formatted: '',
      value: '',
    })

    fireEvent.focusOut(screen.getByRole('textbox'))
    expect(screen.getByRole('textbox')).toHaveValue('')
  })

  it('should not allow negative value if allowNegativeValue is false', async () => {
    render(
      <AmountInput
        id={id}
        prefix="$"
        onValueChange={onValueChangeSpy}
        allowNegativeValue={false}
        defaultValue={123}
      />
    )

    expect(screen.getByRole('textbox')).toHaveValue('$123')

    await userEvent.clear(screen.getByRole('textbox'))
    await userEvent.type(screen.getByRole('textbox'), '-1234')
    expect(onValueChangeSpy).toHaveBeenLastCalledWith(1234, undefined, {
      float: 1234,
      formatted: '$1,234',
      value: '1234',
    })

    expect(screen.getByRole('textbox')).toHaveValue('$1,234')
  })
})
