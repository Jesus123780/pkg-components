import { writeFileSync } from 'node:fs'

import darkDecisions from './tokens/dark-decisions'
import lightDecisions from './tokens/decisions'

type TokenScalar = string | number | boolean
type TokenValue = TokenScalar | null | TokenValue[] | TokenObject
interface TokenObject extends Record<string, TokenValue> {}

interface BuildTokensOptions {
  theme?: 'light' | 'dark'
  selector?: string
}

const toKebabCase = (value: string): string => value
  .replace(/([A-Z])([A-Z])/g, '$1-$2')
  .replace(/([a-z])([A-Z])/g, '$1-$2')
  .replace(/[\s_]+/g, '-')
  .toLowerCase()

const cleanLines = (value = ''): string => value
  .trim()
  .replace(/^\n\n/gm, '\n')

const isTokenObject = (value: TokenValue): value is TokenObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const transformTokens = (
  parentKey: string | null,
  object: TokenObject
): string => Object.entries(object).reduce((transformedTokens, [objectKey, value]) => {
  const customProperty = parentKey !== null
    ? toKebabCase(`${parentKey}-${objectKey}`)
    : toKebabCase(objectKey)

  if (Array.isArray(value)) {
    return `${transformedTokens}\n  --${customProperty}: ${value.join(', ')};`
  }

  if (isTokenObject(value)) {
    return `${transformedTokens}\n${transformTokens(customProperty, value)}`
  }

  if (value === null) {
    throw new TypeError(`Token "${customProperty}" cannot be null`)
  }

  const label = `--${parentKey ?? ''}${parentKey !== null ? '-' : ''}${toKebabCase(objectKey)}`
  return `${transformedTokens}\n  ${label}: ${value};`
}, '')

const buildTokens = ({
  theme = 'light',
  selector = ':root'
}: BuildTokensOptions = {}): void => {
  const decisions: TokenObject = theme === 'dark'
    ? darkDecisions
    : lightDecisions
  const transformedDecisions = transformTokens(null, decisions)
  // Barras de desplazamiento, calendarios y controles nativos siguen el tema.
  const colorScheme = theme === 'dark' ? '  color-scheme: dark;\n' : ''
  const data = `${selector} {\n${colorScheme}${cleanLines(transformedDecisions)}\n}`
  const outputPath = `./stories/assets/public/global.${theme}.css`

  writeFileSync(outputPath, data, 'utf8')
}

buildTokens({ theme: 'light', selector: ':root' })
buildTokens({ theme: 'dark', selector: ':root[data-theme="dark"]' })
