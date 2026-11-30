import React, { forwardRef } from 'react'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { AmountInput } from '../index'
import { setNumberLocale } from '../../../../../../utils/numberLocale'

// Estas specs vienen de react-currency-input-field y asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

describe('<AmountInput/> customInput', () => {
  it('should render with customInput', async () => {
    const customInput = forwardRef<HTMLInputElement>(
      (props: React.InputHTMLAttributes<HTMLInputElement>, ref) => {
        return <input {...props} ref={ref} />
      }
    )

    customInput.displayName = 'CustomInput'

    render(<AmountInput defaultValue="1234" customInput={customInput} />)

    expect(screen.getByRole('textbox')).toHaveValue('1,234')
  })
})
