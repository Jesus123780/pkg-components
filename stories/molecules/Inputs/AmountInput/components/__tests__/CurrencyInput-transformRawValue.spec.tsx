import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AmountInput } from '../index';
import { setNumberLocale } from '../../../../../../utils/numberLocale'

// Estas specs vienen de react-currency-input-field y asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

describe('<AmountInput/> transformRawValue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should transform the value', async () => {
    const onValueChangeSpy = jest.fn();

    render(
      <AmountInput
        prefix="$"
        transformRawValue={(rawValue) => rawValue.replace(/,$/, '.')}
        onValueChange={onValueChangeSpy}
        decimalScale={2}
      />
    );

    await userEvent.type(screen.getByRole('textbox'), '1234,5');
    expect(onValueChangeSpy).toHaveBeenLastCalledWith(1234.5, undefined, {
      float: 1234.5,
      formatted: '$1,234.5',
      value: '1234.5',
    });

    expect(screen.getByRole('textbox')).toHaveValue('$1,234.5');
  });
});
