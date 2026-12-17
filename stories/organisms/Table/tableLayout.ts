/** Pure, deterministic geometry. Never reads animated DOM rectangles. */
export interface WidthColumn {
  id: string
  width?: string
  minWidth?: number
  maxWidth?: number
  draggable?: boolean
  resizable?: boolean
}
export const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n))
const positive = (value: number | undefined, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
export const limits = (column: WidthColumn, globalMin = 72, globalMax = 1000) => {
  const min = Math.ceil(Math.max(positive(globalMin, 72), positive(column.minWidth, 1)))
  return { min, max: Math.max(min, Math.floor(Math.min(positive(globalMax, 1000), positive(column.maxWidth, Infinity)))) }
}
export const normalizeWidth = (column: WidthColumn, value: number, min: number, max: number): number => {
  const bounds = limits(column, min, max)
  return clamp(Math.round(positive(value, bounds.min)), bounds.min, bounds.max)
}
export function calculateWidths(columns: WidthColumn[], viewport: number, overrides: ReadonlyMap<string, number>, min = 72, max = 1000): number[] {
  const available = Math.max(0, Number.isFinite(viewport) ? viewport : 0)
  const result = columns.map(() => 0)
  const flexible: Array<{ index: number; weight: number; min: number; max: number }> = []
  let remaining = available
  columns.forEach((column, index) => {
    const override = overrides.get(column.id)
    const raw = (column.width ?? '1fr').trim().toLowerCase()
    const match = /^(\d+(?:\.\d+)?|\.\d+)(px|%|fr)?$/.exec(raw)
    const value = match ? Number(match[1]) : 1
    const unit = match ? (match[2] ?? 'px') : 'fr'
    if (override !== undefined || unit !== 'fr') {
      result[index] = normalizeWidth(column, override ?? (unit === '%' ? available * value / 100 : value), min, max)
      remaining -= result[index]
    } else {
      flexible.push({ index, weight: positive(value, 1), ...limits(column, min, max) })
    }
  })
  // Solve bounded weighted allocation by monotonic binary search (water filling).
  if (flexible.length) {
    let lo = 0
    let hi = Math.max(...flexible.map(item => item.max / item.weight))
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2
      const sum = flexible.reduce((n, item) => n + clamp(mid * item.weight, item.min, item.max), 0)
      if (sum < remaining) lo = mid
      else hi = mid
    }
    flexible.forEach(item => { result[item.index] = Math.round(clamp(hi * item.weight, item.min, item.max)) })
    let residual = Math.round(clamp(remaining, flexible.reduce((n, item) => n + item.min, 0), flexible.reduce((n, item) => n + item.max, 0))) - flexible.reduce((n, item) => n + result[item.index], 0)
    for (const item of [...flexible].sort((a, b) => columns[a.index].id < columns[b.index].id ? -1 : columns[a.index].id > columns[b.index].id ? 1 : 0)) {
      if (residual > 0 && result[item.index] < item.max) { result[item.index]++; residual-- }
      else if (residual < 0 && result[item.index] > item.min) { result[item.index]--; residual++ }
    }
  }
  return result
}
export function canMove(columns: WidthColumn[], from: number, to: number): boolean {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= columns.length || to >= columns.length || from === to) return false
  // Non-draggable columns are barriers, not just invalid destinations.
  return columns.slice(Math.min(from, to), Math.max(from, to) + 1).every(column => column.draggable !== false)
}
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items]
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= result.length || to >= result.length || from === to) return result
  const [item] = result.splice(from, 1)
  result.splice(to, 0, item)
  return result
}
export function columnCenters(widths: readonly number[]): number[] {
  let x = 0
  return widths.map(width => { const center = x + width / 2; x += width; return center })
}
/** Coordinates are in the original, unanimated content space, including scroll. */
export function collisionIndex(columns: WidthColumn[], widths: number[], source: number, current: number, x: number, hysteresis = 9): number {
  if (!Number.isFinite(x) || widths.length !== columns.length || !columns[source] || !columns[current]) return current
  const centers = columnCenters(widths)
  let target = current
  // Returning toward source uses the midpoint of the column just crossed.
  while (target > source && x < centers[target] - Math.min(hysteresis, widths[target] / 4)) target--
  while (target < source && x > centers[target] + Math.min(hysteresis, widths[target] / 4)) target++
  if (target >= source) {
    while (target + 1 < columns.length && canMove(columns, source, target + 1) && x > centers[target + 1] + Math.min(hysteresis, widths[target + 1] / 4)) target++
  }
  if (target <= source) {
    while (target > 0 && canMove(columns, source, target - 1) && x < centers[target - 1] - Math.min(hysteresis, widths[target - 1] / 4)) target--
  }
  return target
}
export function resizePair(columns: WidthColumn[], widths: readonly number[], index: number, delta: number, min = 72, max = 1000): number[] {
  const next = [...widths]
  const left = columns[index], right = columns[index + 1]
  if (!left || !right || left.resizable === false || right.resizable === false || !Number.isFinite(delta) || widths.length !== columns.length) return next
  const a = limits(left, min, max), b = limits(right, min, max)
  const l = widths[index], r = widths[index + 1]
  if (!Number.isFinite(l) || !Number.isFinite(r)) return next
  const lo = Math.max(a.min - l, r - b.max), hi = Math.min(a.max - l, r - b.min)
  if (lo > hi) return next
  const dx = clamp(Math.round(delta), lo, hi)
  next[index] = l + dx
  next[index + 1] = r - dx
  return next
}
export function edgeVelocity(x: number, left: number, right: number, zone = 76, max = 26): number {
  const size = Math.min(zone, Math.max(0, (right - left) / 2))
  if (!size) return 0
  if (x < left + size) return -max * Math.pow(clamp((left + size - x) / size, 0, 1), 2)
  if (x > right - size) return max * Math.pow(clamp((x - right + size) / size, 0, 1), 2)
  return 0
}
export const sameOrder = <T,>(a: readonly T[], b: readonly T[]): boolean => a.length === b.length && a.every((value, index) => value === b[index])
export function reconcileOrder(incoming: readonly string[], previous: readonly string[]): string[] {
  const allowed = new Set(incoming)
  return Array.from(new Set([...previous.filter(id => allowed.has(id)), ...incoming]))
}

export interface Pagination {
  currentPage: number
  totalPages: number
  pageSize?: number
  mode?: 'client' | 'server'
}
export const pageOffset = (pagination?: Pagination): number => {
  if (!pagination) return 0
  const page = Number.isFinite(pagination.currentPage) ? Math.max(1, Math.trunc(pagination.currentPage)) : 1
  return (page - 1) * pageLength(pagination)
}
const pageLength = (pagination: Pagination): number => Number.isFinite(pagination.pageSize) ? Math.max(1, Math.trunc(pagination.pageSize!)) : 100
export function paginateRows<T>(rows: T[], pagination?: Pagination, compare?: ((a: T, b: T) => number) | null): T[] {
  if (pagination?.mode === 'server') return rows
  const source = compare ? rows.map((row, index) => ({ row, index })).sort((a, b) => compare(a.row, b.row) || a.index - b.index).map(item => item.row) : rows
  if (!pagination) return source
  const offset = pageOffset(pagination)
  return source.slice(offset, offset + pageLength(pagination))
}

/**
 * Header geometry, mirrored from styles.module.css (keep both in sync):
 * cell padding 0.5rem per side, grip gutter 0.75rem, flow gap 0.25rem,
 * sort controls 2x24px + 1px borders, format button 24px, floating controls inset 2px.
 */
export const HEADER_GEOMETRY = { padding: 8, grip: 12, gap: 4, sort: 50, format: 24, inset: 2, safety: 4 } as const

export interface HeaderFitInput {
  titleWidth: number
  justify: string
  grip: boolean
  sortable: boolean
  format: boolean
}

/** Footprint of the floating controls in centered / end columns (matches --header-controls-reserve). */
export const headerControlsReserve = ({ sortable, format }: Pick<HeaderFitInput, 'sortable' | 'format'>): number => {
  const { sort, format: formatWidth, inset } = HEADER_GEOMETRY
  if (sortable && format) return inset + sort + inset + formatWidth + inset
  if (sortable) return inset + sort + inset
  if (format) return inset + formatWidth + inset
  return 0
}

/**
 * Smallest cell width that shows the whole title next to its controls without overlap.
 * `compact` keeps controls on one side; `mirror` also reserves the opposite side so a
 * centered title stays on the column axis.
 */
export function headerFitWidths (input: HeaderFitInput): { compact: number, mirror: number } {
  const { padding, grip, gap, sort, format, safety } = HEADER_GEOMETRY
  const title = Math.max(0, Math.ceil(input.titleWidth))
  const gutter = input.grip ? grip : 0
  if (input.justify !== 'center' && input.justify !== 'flex-end') {
    const controls = (input.sortable ? gap + sort : 0) + (input.format ? gap + format : 0)
    const width = padding * 2 + gutter + title + controls + safety
    return { compact: width, mirror: width }
  }
  const reserve = headerControlsReserve(input)
  const compact = padding * 2 + gutter + title + reserve + safety
  const mirror = padding * 2 + Math.max(gutter, reserve) + title + reserve + safety
  return { compact, mirror: input.justify === 'center' ? mirror : compact }
}
