import { createRef } from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { AmountInput } from '../index';
import { setNumberLocale } from '../../../../../../utils/numberLocale'

// Estas specs vienen de react-currency-input-field y asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

describe('<AmountInput/> ref', () => {
  it('should be able to add HTML ref to component', async () => {
    const ref = createRef<HTMLInputElement>();

    render(<AmountInput value="123456789" ref={ref} />);

    expect(screen.getByRole('textbox')).toBe(ref.current);
  });
});
