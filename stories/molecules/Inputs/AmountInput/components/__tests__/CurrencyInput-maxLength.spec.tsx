import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AmountInput } from '../index'
import { setNumberLocale } from '../../../../../../utils/numberLocale'

// Estas specs vienen de react-currency-input-field y asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

describe('<AmountInput/> maxLength', () => {
  const onValueChangeSpy = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should not allow more values than max length', async () => {
    render(
      <AmountInput prefix="£" onValueChange={onValueChangeSpy} maxLength={3} defaultValue={123} />
    )

    expect(screen.getByRole('textbox')).toHaveValue('£123')

    await userEvent.type(screen.getByRole('textbox'), '4')
    expect(onValueChangeSpy).not.toHaveBeenCalled()

    expect(screen.getByRole('textbox')).toHaveValue('£123')
  })

  it('should apply max length rule to negative value', async () => {
    render(
      <AmountInput
        prefix="£"
        onValueChange={onValueChangeSpy}
        maxLength={3}
        defaultValue={-123}
      />
    )

    expect(screen.getByRole('textbox')).toHaveValue('-£123')

    await userEvent.type(screen.getByRole('textbox'), '4')
    expect(onValueChangeSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('textbox')).toHaveValue('-£123')

    await userEvent.type(screen.getByRole('textbox'), '{Backspace}5')
    expect(onValueChangeSpy).toHaveBeenLastCalledWith(-125, undefined, {
      float: -125,
      formatted: '-£125',
      value: '-125',
    })
    expect(screen.getByRole('textbox')).toHaveValue('-£125')
  })
})
