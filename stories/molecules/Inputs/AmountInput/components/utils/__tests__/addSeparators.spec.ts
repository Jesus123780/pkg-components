import { addSeparators } from '../addSeparators';
import { setNumberLocale } from '../../../../../../../utils/numberLocale'

// Specs de react-currency-input-field: asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

describe('Separators', () => {
  it('should add separator in string', () => {
    expect(addSeparators('1000000')).toEqual('1,000,000');
  });

  it('should use custom separator when provided', () => {
    expect(addSeparators('1000000', '.')).toEqual('1.000.000');
  });
});
