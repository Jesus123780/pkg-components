/** Stable comparator: invalid values always last, in both directions. */
export type SortDirection = 0 | 1
export interface OrderColumnInput { key: string, [key: string]: unknown }
const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })
export const resolvePath = (obj: unknown, path?: string): unknown => {
  if (obj == null || !path) return undefined
  let current: unknown = obj
  for (const part of path.split('.').filter(Boolean)) {
    if (current == null || ['__proto__', 'prototype', 'constructor'].includes(part)) return undefined
    if (typeof current !== 'object' && typeof current !== 'function') return undefined
    if (!Object.prototype.hasOwnProperty.call(current, part)) return undefined
    current = (current as Record<string, unknown>)[part]
  }
  return current
}
type Value = number | bigint | boolean | string | null
const normalize = (input: unknown): Value => {
  let value = input
  if (value instanceof Date) value = value.getTime()
  else if (value && typeof value === 'object') {
    try { value = value.valueOf() } catch { return null }
  }
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'bigint' || typeof value === 'boolean' || typeof value === 'string') return value
  return null
}
const rank = (value: Exclude<Value, null>): number => typeof value === 'number' || typeof value === 'bigint' ? 0 : typeof value === 'boolean' ? 1 : 2
export const compareValues = (a: unknown, b: unknown, direction: SortDirection = 0): number => {
  const first = normalize(a); const second = normalize(b)
  if (first === null || second === null) return first === second ? 0 : first === null ? 1 : -1
  const firstRank = rank(first); const secondRank = rank(second)
  let diff = firstRank - secondRank
  if (firstRank === secondRank) {
    if ((typeof first === 'number' || typeof first === 'bigint') && (typeof second === 'number' || typeof second === 'bigint')) diff = first < second ? -1 : first > second ? 1 : 0
    else if (typeof first === 'boolean' && typeof second === 'boolean') diff = Number(first) - Number(second)
    else diff = collator.compare(String(first), String(second))
  }
  return direction === 1 ? -diff : diff
}
export const orderColumn = (prev: Record<string, unknown>, post: Record<string, unknown>, currentColumn: OrderColumnInput = { key: '' }): number => currentColumn.key !== '' ? compareValues(resolvePath(prev, currentColumn.key), resolvePath(post, currentColumn.key), currentColumn[currentColumn.key] === 1 ? 1 : 0) : 0
export const stableSort = <T,>(items: T[], compare: (a: T, b: T) => number): T[] => items.map((value, index) => ({ value, index })).sort((a, b) => {
  const result = compare(a.value, b.value)
  return result === 0 || Number.isNaN(result) ? a.index - b.index : result
}).map(item => item.value)
