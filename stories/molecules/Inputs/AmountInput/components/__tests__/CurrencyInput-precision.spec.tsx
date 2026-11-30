import '@testing-library/jest-dom'
import { render, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AmountInput } from '../index'
import { setNumberLocale } from '../../../../../../utils/numberLocale'

// Estas specs vienen de react-currency-input-field y asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

describe('<AmountInput formatValueOnBlur/> decimalScale', () => {
  const onValueChangeSpy = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should pad to decimalScale of 5 on blur', async () => {
    render(<AmountInput formatValueOnBlur prefix="£" onValueChange={onValueChangeSpy} decimalScale={5} />)

    await userEvent.type(screen.getByRole('textbox'), '1.5')
    fireEvent.focusOut(screen.getByRole('textbox'))

    expect(onValueChangeSpy).toHaveBeenCalledWith(1.5, undefined, {
      float: 1.5,
      formatted: '£1.50000',
      value: '1.50000',
    })

    expect(screen.getByRole('textbox')).toHaveValue('£1.50000')
  })

  it('should pad to decimalScale of 2 on blur', async () => {
    const onBlurSpy = jest.fn()
    render(
      <AmountInput formatValueOnBlur
        prefix="£"
        onValueChange={onValueChangeSpy}
        onBlur={onBlurSpy}
        decimalScale={2}
      />
    )

    await userEvent.type(screen.getByRole('textbox'), '1')
    fireEvent.focusOut(screen.getByRole('textbox'))

    expect(onBlurSpy).toHaveBeenCalled()

    expect(onValueChangeSpy).toHaveBeenCalledWith(1, undefined, {
      float: 1,
      formatted: '£1.00',
      value: '1.00',
    })

    expect(screen.getByRole('textbox')).toHaveValue('£1.00')
  })
})
