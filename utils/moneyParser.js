/** @type {Record<string, string>} */
const locale = {
  COP: 'es-CO'
}
// Parse a number into money format, this receives amount in cents.
/**
 * @param {string} currency
 * @param {number} valueInCents
 * @param {boolean} showSymbol
 * @returns {string}
 */
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function moneyParser (currency, valueInCents, showSymbol) {
  const settings = { style: 'currency', currency, currencyDisplay: 'code' }
  const money = valueInCents / 100
  const moneyFormatted = new Intl.NumberFormat(
    locale[currency],
    settings
  ).format(money)
  return showSymbol
    ? appendSymbol(moneyFormatted, currency)
    : moneyFormatted
}

/**
 * @param {string} numberFormatted
 * @param {string} currency
 * @returns {string}
 */
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
function appendSymbol (numberFormatted, currency) {
  const splittedValue = numberFormatted.includes('-')
    ? numberFormatted.split(`-${currency}`)
    : numberFormatted.split(`${currency}`)
  const negativeSymbol = numberFormatted.includes('-') ? '-' : ''
  return `${negativeSymbol}${currency} $${splittedValue[1].trim()}`
}

/**
 * @param {string} currency
 * @param {number} valueInCents
 * @returns {string}
 */
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function moneyParserNoCurrency (currency, valueInCents) {
  const moneyParsed = moneyParser(currency, valueInCents, true)
  return moneyParsed.replace(' ', '').replace(currency, '')
}
