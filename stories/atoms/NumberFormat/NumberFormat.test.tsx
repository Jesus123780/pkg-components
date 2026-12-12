import { render } from '@testing-library/react'

import { getNumberLocale, setNumberLocale } from '../../../utils/numberLocale'
import { NumberFormat } from './index'

it('formats exact amounts and displays a single sign and currency symbol', () => {
  const previous = getNumberLocale()
  setNumberLocale('es-CO')
  try {
    const { container, rerender } = render(<NumberFormat value='9007199254740993.58' currency='COP' sign='additional' />)
    expect(container.textContent).toBe('+\u00a0$ 9.007.199.254.740.993,58')
    rerender(<NumberFormat value='-3.58' currency='COP' sign='additional' />)
    expect(container.textContent).toBe('−$ 3,58')
    rerender(<NumberFormat value='0.00' currency='COP' />)
    expect(container.textContent).toBe('$ 0')
    rerender(<NumberFormat value={null} currency='COP' sign='additional' />)
    expect(container.textContent).toBe('—')
    setNumberLocale('en-US')
    rerender(<NumberFormat value='1234.56' currency='USD' sign='deduction' />)
    expect(container.textContent).toBe('− $1,234.56')
  } finally {
    setNumberLocale(previous)
  }
})
