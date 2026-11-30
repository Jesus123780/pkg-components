import { removeSeparators } from '../removeSeparators';
import { setNumberLocale } from '../../../../../../../utils/numberLocale'

// Specs de react-currency-input-field: asumen separadores en-US.
beforeAll(() => { setNumberLocale('en-US') })
afterAll(() => { setNumberLocale('es-CO') })

describe('removeSeparators', () => {
  it('should remove separators in string', () => {
    expect(removeSeparators('1,000,000')).toEqual('1000000');
  });

  it('should use custom separator when provided', () => {
    expect(removeSeparators('1.000.000', '.')).toEqual('1000000');
  });
});
