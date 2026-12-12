/** Text formats WhatsApp renders (https://faq.whatsapp.com/539178204879377). */
export type WhatsAppFormat =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'monospace'
  | 'code'
  | 'bulleted'
  | 'numbered'
  | 'quote'

export interface TextSelection {
  value: string
  start: number
  end: number
}

const INLINE: Record<'bold' | 'italic' | 'strike' | 'monospace' | 'code', string> = {
  bold: '*',
  italic: '_',
  strike: '~',
  monospace: '```',
  code: '`'
}

const LINE_PREFIX: Record<'bulleted' | 'numbered' | 'quote', (index: number) => string> = {
  bulleted: () => '- ',
  numbered: index => `${index + 1}. `,
  quote: () => '> '
}

const PREFIX_PATTERN: Record<'bulleted' | 'numbered' | 'quote', RegExp> = {
  bulleted: /^- /,
  numbered: /^\d+\. /,
  quote: /^> /
}

/**
 * Applies a WhatsApp format to the selection. Inline formats wrap the
 * selection (or unwrap it if already wrapped); WhatsApp does not render a
 * marker next to a space, so surrounding spaces stay outside it. Line formats
 * toggle a prefix on every selected line.
 */
export const applyWhatsAppFormat = ({ value, start, end }: TextSelection, format: WhatsAppFormat): TextSelection => {
  if (format in INLINE) {
    const marker = INLINE[format as keyof typeof INLINE]
    const selected = value.slice(start, end)
    const leading = selected.length - selected.trimStart().length
    const trailing = selected.length - selected.trimEnd().length
    const innerStart = start + leading
    const innerEnd = Math.max(innerStart, end - trailing)
    const inner = value.slice(innerStart, innerEnd)
    const before = value.slice(0, innerStart)
    const after = value.slice(innerEnd)

    if (before.endsWith(marker) && after.startsWith(marker)) {
      const unwrapped = before.slice(0, -marker.length) + inner + after.slice(marker.length)
      return { value: unwrapped, start: innerStart - marker.length, end: innerEnd - marker.length }
    }
    const wrapped = before + marker + inner + marker + after
    return { value: wrapped, start: innerStart + marker.length, end: innerEnd + marker.length }
  }

  const kind = format as keyof typeof LINE_PREFIX
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const nextBreak = value.indexOf('\n', Math.max(start, end - (end > start ? 1 : 0)))
  const lineEnd = nextBreak === -1 ? value.length : nextBreak
  const lines = value.slice(lineStart, lineEnd).split('\n')
  const allPrefixed = lines.every(line => PREFIX_PATTERN[kind].test(line))
  const changed = lines
    .map((line, index) => (allPrefixed ? line.replace(PREFIX_PATTERN[kind], '') : LINE_PREFIX[kind](index) + line))
    .join('\n')
  const next = value.slice(0, lineStart) + changed + value.slice(lineEnd)
  return { value: next, start: lineStart, end: lineStart + changed.length }
}

/** Replaces the selection with `text` and places the caret after it. */
export const insertAtSelection = ({ value, start, end }: TextSelection, text: string): TextSelection => {
  const next = value.slice(0, start) + text + value.slice(end)
  const caret = start + text.length
  return { value: next, start: caret, end: caret }
}

export type PreviewNode =
  | { type: 'text', text: string }
  | { type: 'bold' | 'italic' | 'strike' | 'code' | 'monospace', children: PreviewNode[] }

const INLINE_RULES: Array<{ type: 'bold' | 'italic' | 'strike' | 'code', marker: string }> = [
  { type: 'bold', marker: '*' },
  { type: 'italic', marker: '_' },
  { type: 'strike', marker: '~' },
  { type: 'code', marker: '`' }
]

const isWordChar = (char: string | undefined): boolean => char !== undefined && /[0-9A-Za-z\u00C0-\u024F]/.test(char)

/**
 * Parses one line into preview nodes following WhatsApp's rules: a marker
 * opens only when not preceded by a letter/number and the content does not
 * start or end with a space.
 */
export const parseWhatsAppInline = (text: string): PreviewNode[] => {
  const nodes: PreviewNode[] = []
  let buffer = ''
  let index = 0
  const flush = (): void => {
    if (buffer) nodes.push({ type: 'text', text: buffer })
    buffer = ''
  }

  while (index < text.length) {
    if (text.startsWith('```', index)) {
      const close = text.indexOf('```', index + 3)
      if (close > index + 3) {
        flush()
        nodes.push({ type: 'monospace', children: [{ type: 'text', text: text.slice(index + 3, close) }] })
        index = close + 3
        continue
      }
    }
    const rule = INLINE_RULES.find(candidate => text[index] === candidate.marker)
    if (rule && !isWordChar(text[index - 1])) {
      const close = text.indexOf(rule.marker, index + 1)
      const inner = close === -1 ? '' : text.slice(index + 1, close)
      if (close > index + 1 && inner.trim() === inner && !isWordChar(text[close + 1])) {
        flush()
        nodes.push({
          type: rule.type,
          children: rule.type === 'code' ? [{ type: 'text', text: inner }] : parseWhatsAppInline(inner)
        })
        index = close + 1
        continue
      }
    }
    buffer += text[index]
    index++
  }
  flush()
  return nodes
}
