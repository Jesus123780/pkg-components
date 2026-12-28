'use client'

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import {
  compareValues,
  resolvePath,
  type SortDirection
} from './orderColumn'
import { calculateWidths, canMove, clamp, headerFitWidths, collisionIndex, columnCenters, edgeVelocity, moveItem, reconcileOrder, resizePair, sameOrder, pageOffset, paginateRows } from './tableLayout'
import { Icon } from '../../atoms'
import { getGlobalStyle } from '../../../helpers'
import styles from './styles.module.css'
import { useDateFormatter, type DateFormatter } from '../../../hooks/useDateFormatter'

export { Section } from './Section'

type ColumnJustify = 'flex-start' | 'flex-end' | 'center'

export type TableColumnDataType =
  | 'unknown'
  | 'text'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'time'

export type TableDateFormat =
  | 'auto'
  | 'date'
  | 'dateTimeMinutes'
  | 'dateTimeSeconds'
  | 'dateTimeMilliseconds'
  | 'timeMinutes'
  | 'timeSeconds'
  | 'timeMilliseconds'
  | 'iso'

export interface TableTitleColumn {
  /**
   * ID estable recomendado.
   * Si no existe se usa key -> name -> índice.
   */
  id?: string
  name: string
  key?: string
  justify?: ColumnJustify
  width?: string

  /** Muestra los controles de ordenamiento. */
  arrow?: boolean

  /** Permite individualizar capacidades por columna. */
  sortable?: boolean
  draggable?: boolean
  resizable?: boolean

  /** Límites individuales opcionales. */
  minWidth?: number
  maxWidth?: number

  /**
   * Tipo explícito. Si no se informa, Table hace inferencia conservadora
   * a partir del nombre/key y de una muestra de valores.
   */
  dataType?: TableColumnDataType

  /**
   * Formato visual aplicado únicamente cuando se selecciona desde el menú
   * de la columna. `auto` deja el valor original intacto.
   */
  displayFormat?: TableDateFormat

  render?: () => JSX.Element | null
}

export interface TableSortChange {
  id: string
  key: string
  direction: SortDirection
}

export interface TableColumnFormatChange {
  id: string
  key?: string
  dataType: TableColumnDataType
  format: TableDateFormat
}

export interface TableProps {
  titles: TableTitleColumn[]
  bgRow?: string
  data?: any[]
  pointer?: boolean
  loading?: boolean
  header?: boolean
  checkbox?: boolean

  pagination?: {
    currentPage: number
    totalPages: number
    pageSize?: number
    /** server: data already contains the requested page. Default: client. */
    mode?: 'client' | 'server'
  }

  renderBody: (
    data: any[],
    titles: TableTitleColumn[],
    indexFirstElem: number
  ) => JSX.Element[]

  handleCheckedAll?: (check: boolean) => void

  /** Capacidades opcionales. */
  enableColumnDrag?: boolean
  enableKeyboardNav?: boolean
  enableColumnResize?: boolean
  enableColumnFormatting?: boolean
  autoDetectColumnTypes?: boolean
  multiColumnSort?: boolean

  /** Persistencia local opcional. */
  columnStorageKey?: string

  /** Hook del consumidor para guardar el layout en backend/context. */
  onColumnsChange?: (columns: TableTitleColumn[]) => void

  /** Hook del consumidor para observar el ordenamiento. */
  onSortChange?: (sort: TableSortChange[]) => void

  /**
   * Orden que muestra la cabecera cuando también se elige fuera de la tabla (p. ej. un selector táctil).
   * Los clics siguen llegando por `onSortChange`: el consumidor guarda ese valor y lo devuelve aquí.
   */
  sort?: readonly TableSortChange[]

  /** Hook específico para cambios de formato de columna. */
  onColumnFormatChange?: (
    change: TableColumnFormatChange
  ) => void

  /** @deprecated el locale y el formato salen de la configuración regional del comercio (useDateFormatter). */
  dateFormatLocale?: string

  /** Ancho global mínimo/máximo. */
  minColumnWidth?: number
  maxColumnWidth?: number

  /**
   * Mantiene compatibilidad con tu implementación actual:
   * renderBody genera hijos en el orden original de titles y Table los
   * reordena automáticamente al cambiar el orden de columnas.
   */
  reorderBodyChildren?: boolean

  /** Se dispara cuando un arrastre de columna supera el umbral y empieza. */
  onColumnDragStart?: (change: TableColumnDragStart) => void

  /** Se dispara al soltar o cancelar un arrastre de columna. */
  onColumnDragEnd?: (change: TableColumnDragEnd) => void

  /** Fija la primera columna (cabecera y cuerpo) durante el desplazamiento horizontal. */
  stickyFirstColumn?: boolean

  /**
   * Borde y radio propios de la tabla. `false` la integra en una tarjeta que ya los tiene
   * (sin caja anidada); los separadores entre filas se conservan. Por defecto `true`.
   */
  bordered?: boolean

  /** Clase adicional para el contenedor externo. */
  className?: string
}

export interface TableColumnDragStart {
  columnId: string
  index: number
}

export interface TableColumnDragEnd extends TableColumnDragStart {
  /** Índice visual final (igual a index si no hubo movimiento o se canceló). */
  to: number
  cancelled: boolean
}

interface RuntimeColumn extends TableTitleColumn {
  id: string
}

interface LayoutState {
  order: string[]
  widths: Map<string, number>
  formats: Map<string, TableDateFormat>
}
const EMPTY_LAYOUT: LayoutState = { order: [], widths: new Map(), formats: new Map() }
interface LatestLayout {
  columns: RuntimeColumn[]
  widths: number[]
  layout: LayoutState
  committedOrder: string[]
  min: number
  max: number
  storageKey?: string
  onColumnsChange?: TableProps['onColumnsChange']
  onColumnDragStart?: TableProps['onColumnDragStart']
  onColumnDragEnd?: TableProps['onColumnDragEnd']
}
interface GestureBase {
  pointerId: number
  index: number
  columns: RuntimeColumn[]
  widths: number[]
  startX: number
  x: number
  y: number
  startScroll: number
  cleanup: () => void
}
type Gesture = GestureBase & ({ kind: 'drag', id: string, target: number, center: number, grabX: number, grabY: number, height: number, started: boolean, timestamp: number | null, scrollRemainder: number } | { kind: 'resize', nextWidths: number[], min: number, max: number })

interface DragOverlayState {
  columnId: string
  width: number
  height: number
  top: number
  left: number
}

interface FormatMenuState {
  columnId: string
  top: number
  left: number
}

const DEFAULT_MIN_WIDTH = 72
const EMPTY_TITLE_WIDTHS: ReadonlyMap<string, number> = new Map()

const sameTitleWidths = (a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): boolean =>
  a.size === b.size && Array.from(b).every(([id, width]) => a.get(id) === width)

/** Same rule the header uses to render its sort controls. */
const isSortableColumn = (column: { key?: string, sortable?: boolean, arrow?: boolean }): boolean =>
  Boolean(column.key) && column.sortable !== false && (column.arrow === true || column.sortable === true)
const DEFAULT_MAX_WIDTH = 1000
const TYPE_SAMPLE_SIZE = 40

const DATE_ONLY_RE =
  /^\d{4}-\d{2}-\d{2}$/

const DATETIME_RE =
  /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?\s?(?:Z|[+-]\d{2}(?::?\d{2})?)?$/

const TIME_ONLY_RE =
  /^\d{1,2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?$/

const DATE_KEY_HINT_RE =
  /(date|fecha|time|hora|timestamp|created|updated|modified|finalized|completed|started|ended|at$|_at$)/i

const DATE_FORMATS: Array<{
  value: TableDateFormat
  label: string
  description: string
}> = [
  {
    value: 'auto',
    label: 'Automático',
    description: 'Conserva el valor original'
  },
  {
    value: 'date',
    label: 'Fecha',
    description: 'Solo año, mes y día'
  },
  {
    value: 'dateTimeMinutes',
    label: 'Fecha + hora',
    description: 'HH:MM'
  },
  {
    value: 'dateTimeSeconds',
    label: 'Fecha + hora + segundos',
    description: 'HH:MM:SS'
  },
  {
    value: 'dateTimeMilliseconds',
    label: 'Fecha + milisegundos',
    description: 'HH:MM:SS.MS'
  },
  {
    value: 'timeMinutes',
    label: 'Hora',
    description: 'HH:MM'
  },
  {
    value: 'timeSeconds',
    label: 'Hora + segundos',
    description: 'HH:MM:SS'
  },
  {
    value: 'timeMilliseconds',
    label: 'Hora + milisegundos',
    description: 'HH:MM:SS.MS'
  },
  {
    value: 'iso',
    label: 'ISO 8601',
    description: 'Valor completo ISO'
  }
]

const getColumnId = (
  column: TableTitleColumn,
  index: number
): string => {
  const raw = column.id ?? column.key ?? column.name

  if (raw && raw.trim()) {
    return raw
  }

  return `__column_${index}`
}

// MediaQueryList.matches is live: query once instead of on every animation frame.
let reducedMotionQuery: MediaQueryList | null | undefined
const shouldReduceMotion = (): boolean => {
  if (typeof window === 'undefined') return false
  if (reducedMotionQuery === undefined) {
    reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  }
  return reducedMotionQuery?.matches ?? false
}

/** Swallows the synthetic click the browser emits right after a drag/resize ends. */
const suppressNextClick = (): void => {
  if (typeof window === 'undefined') return
  const handler = (event: MouseEvent): void => {
    event.preventDefault()
    event.stopPropagation()
    window.removeEventListener('click', handler, true)
  }
  window.addEventListener('click', handler, true)
  window.setTimeout(() => window.removeEventListener('click', handler, true), 0)
}

const cellKey = (row: number, col: number): string => {
  return `${row}:${col}`
}

const isValidDateFormat = (
  value: unknown
): value is TableDateFormat => {
  return DATE_FORMATS.some(
    format => format.value === value
  )
}

const isFiniteNumber = (value: unknown): value is number => {
  return (
    typeof value === 'number' &&
    Number.isFinite(value)
  )
}

const hasDateKeyHint = (
  column: TableTitleColumn
): boolean => {
  return DATE_KEY_HINT_RE.test(
    column.key ?? column.name
  )
}

const isEpochLike = (
  value: unknown
): boolean => {
  if (!isFiniteNumber(value)) return false

  const absolute = Math.abs(value)

  return (
    absolute >= 1_000_000_000 &&
    absolute <= 10_000_000_000_000_000
  )
}

const detectTemporalStringType = (
  value: string
): 'date' | 'datetime' | 'time' | null => {
  const trimmed = value.trim()

  if (!trimmed) return null

  if (DATE_ONLY_RE.test(trimmed)) {
    return 'date'
  }

  if (DATETIME_RE.test(trimmed)) {
    return 'datetime'
  }

  if (TIME_ONLY_RE.test(trimmed)) {
    return 'time'
  }

  return null
}

const inferColumnDataType = (
  column: TableTitleColumn,
  rows: any[]
): TableColumnDataType => {
  if (column.dataType && column.dataType !== 'unknown') {
    return column.dataType
  }

  if (!column.key || !Array.isArray(rows) || rows.length === 0) {
    return 'unknown'
  }

  const sample = rows
    .slice(0, TYPE_SAMPLE_SIZE)
    .map(row => resolvePath(row, column.key))
    .filter(value => value !== null && value !== undefined && value !== '')

  if (sample.length === 0) return 'unknown'

  const booleanRatio =
    sample.filter(value => typeof value === 'boolean').length /
    sample.length

  if (booleanRatio >= 0.8) {
    return 'boolean'
  }

  const numberRatio =
    sample.filter(value => isFiniteNumber(value)).length /
    sample.length

  if (numberRatio >= 0.8) {
    if (
      hasDateKeyHint(column) &&
      sample.filter(isEpochLike).length / sample.length >= 0.8
    ) {
      return 'datetime'
    }

    return 'number'
  }

  let dateCount = 0
  let datetimeCount = 0
  let timeCount = 0

  sample.forEach(value => {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      datetimeCount += 1
      return
    }

    if (typeof value !== 'string') return

    const detected = detectTemporalStringType(value)

    if (detected === 'date') dateCount += 1
    if (detected === 'datetime') datetimeCount += 1
    if (detected === 'time') timeCount += 1
  })

  const temporalRatio =
    (dateCount + datetimeCount + timeCount) /
    sample.length

  if (temporalRatio >= 0.8) {
    if (datetimeCount > 0) return 'datetime'
    if (dateCount > 0) return 'date'
    if (timeCount > 0) return 'time'
  }

  /**
   * Fallback conservador: para nombres claramente temporales aceptamos
   * valores Date o epoch incluso cuando la muestra es corta.
   */
  if (hasDateKeyHint(column)) {
    const hasTemporalValue = sample.some(value => {
      if (value instanceof Date) {
        return !Number.isNaN(value.getTime())
      }

      if (isEpochLike(value)) return true

      return (
        typeof value === 'string' &&
        detectTemporalStringType(value) !== null
      )
    })

    if (hasTemporalValue) {
      return 'datetime'
    }
  }

  return 'text'
}

const parseTemporalValue = (
  value: unknown
): Date | null => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : new Date(value.getTime())
  }

  if (isFiniteNumber(value) && isEpochLike(value)) {
    const milliseconds =
      Math.abs(value) < 100_000_000_000
        ? value * 1000
        : value

    const date = new Date(milliseconds)

    return Number.isNaN(date.getTime())
      ? null
      : date
  }

  if (typeof value !== 'string') return null

  const trimmed = value.trim()

  if (!trimmed) return null

  if (DATE_ONLY_RE.test(trimmed)) {
    const [year, month, day] = trimmed
      .split('-')
      .map(Number)

    const localDate = new Date(
      year,
      month - 1,
      day
    )

    return Number.isNaN(localDate.getTime()) || localDate.getFullYear() !== year || localDate.getMonth() !== month - 1 || localDate.getDate() !== day ? null : localDate
  }

  if (TIME_ONLY_RE.test(trimmed)) {
    const localDate = new Date(2000, 0, 1)
    const [hour, minute, secondsPart] = trimmed.split(':')
    const [second, millisecondsPart] = (
      secondsPart ?? '0'
    ).split('.')

    if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null
    localDate.setHours(
      Number(hour),
      Number(minute),
      Number(second),
      Number(
        `${millisecondsPart ?? '0'}`.padEnd(3, '0').slice(0, 3)
      )
    )

    return Number.isNaN(localDate.getTime())
      ? null
      : localDate
  }

  if (!DATETIME_RE.test(trimmed)) return null
  // Backend sends 'YYYY-MM-DD HH:mm:ss.SSS -05:00': normalize to ISO so every engine parses it.
  const iso = trimmed
    .replace(' ', 'T')
    .replace(/\s+(?=[Z+-])/, '')
    .replace(/([+-]\d{2})(\d{2})?$/, (_match, hours: string, minutes?: string) => `${hours}:${minutes ?? '00'}`)
  const date = new Date(iso)

  return Number.isNaN(date.getTime())
    ? null
    : date
}

const TIME_OPTIONS: Record<'minutes' | 'seconds' | 'milliseconds', Intl.DateTimeFormatOptions> = {
  minutes: { hour: '2-digit', minute: '2-digit', hour12: false },
  seconds: { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false },
  milliseconds: { hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3, hour12: false }
}

/**
 * Dates follow the store pattern (DD/MM/YYYY, MM/DD/YYYY or YYYY-MM-DD) and
 * timezone through `formatter`; times are always rendered as 24h.
 */
const formatTemporalValue = (
  value: unknown,
  format: TableDateFormat,
  formatter: DateFormatter
): unknown => {
  if (format === 'auto') return value

  const date = parseTemporalValue(value)

  if (!date) return value

  if (format === 'iso') {
    return date.toISOString()
  }

  const time = (precision: keyof typeof TIME_OPTIONS): string => formatter.formatDateIntl(date, TIME_OPTIONS[precision])

  try {
    switch (format) {
      case 'date': return formatter.formatDate(date)
      case 'dateTimeMinutes': return `${formatter.formatDate(date)} ${time('minutes')}`
      case 'dateTimeSeconds': return `${formatter.formatDate(date)} ${time('seconds')}`
      case 'dateTimeMilliseconds': return `${formatter.formatDate(date)} ${time('milliseconds')}`
      case 'timeMinutes': return time('minutes')
      case 'timeSeconds': return time('seconds')
      case 'timeMilliseconds': return time('milliseconds')
      default: return value
    }
  } catch {
    return value
  }
}

const setPathValue = (
  source: any,
  path: string,
  value: unknown
): any => {
  const parts = path.split('.').filter(Boolean)

  if (parts.length === 0 || parts.some(part => ['__proto__', 'constructor', 'prototype'].includes(part))) return source

  const root = Array.isArray(source)
    ? source.slice()
    : { ...(source ?? {}) }

  let cursor = root

  parts.forEach((part, index) => {
    if (index === parts.length - 1) {
      cursor[part] = value
      return
    }

    const next = cursor[part]

    cursor[part] = Array.isArray(next)
      ? next.slice()
      : { ...(next ?? {}) }

    cursor = cursor[part]
  })

  return root
}

export const TableCell: React.FC<{
  row: number
  col: number
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
  /** false: la celda no es una parada de teclado (tablas sin navegación por celdas cuyos controles ya reciben el foco). */
  focusable?: boolean
}> = ({
  row,
  col,
  children,
  className,
  style,
  focusable = true
}) => {
  return (
    <div
      className={`${styles.tableCell}${className ? ` ${className}` : ''}`}
      style={{
        outline: 'none',
        ...style
      }}
      data-table-cell={cellKey(row, col)}
      tabIndex={focusable ? 0 : undefined}
      role='gridcell'
    >
      {children}
    </div>
  )
}

const EMPTY_DATA: any[] = []

export const Table: React.FC<TableProps> = ({
  titles,
  bgRow,
  pointer = false,
  loading = false,
  checkbox = false,
  handleCheckedAll,
  data = EMPTY_DATA,
  renderBody,
  header = true,
  enableColumnDrag = true,
  enableKeyboardNav = true,
  enableColumnResize = true,
  enableColumnFormatting = true,
  autoDetectColumnTypes = true,
  multiColumnSort = false,
  columnStorageKey,
  onColumnsChange,
  onSortChange,
  sort,
  onColumnFormatChange,
  minColumnWidth = DEFAULT_MIN_WIDTH,
  maxColumnWidth = DEFAULT_MAX_WIDTH,
  reorderBodyChildren = true,
  pagination,
  onColumnDragStart,
  onColumnDragEnd,
  stickyFirstColumn = false,
  bordered = true,
  className
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const headerRefs = useRef(new Map<string, HTMLDivElement>())
  const formatMenuRef = useRef<HTMLDivElement | null>(null)
  const dragOverlayRef = useRef<HTMLDivElement | null>(null)
  const [layout, setLayout] = useState<LayoutState>(() => ({ order: [], widths: new Map(), formats: new Map() }))
  const [viewportWidth, setViewportWidth] = useState(960)
  const [preview, setPreview] = useState<string[] | null>(null)
  const [resizeActive, setResizeActive] = useState(false)
  const [dragOverlay, setDragOverlay] = useState<DragOverlayState | null>(null)
  const dateFormatter = useDateFormatter()
  const [formatMenu, setFormatMenu] = useState<FormatMenuState | null>(null)
  const [sortState, setSortState] = useState<TableSortChange[]>(() => sort?.map(item => ({ ...item })) ?? [])
  const [isColumnDropSettling, setIsColumnDropSettling] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const gestureRef = useRef<Gesture | null>(null)
  const restoreFocusRef = useRef<string | null>(null)
  const animationRef = useRef(new Map<HTMLElement, Animation>())
  const flipRef = useRef<Map<HTMLElement, DOMRect> | null>(null)
  const landingRef = useRef<{ id: string, x: number, y: number } | null>(null)
  const landingAnimationRef = useRef<Animation | null>(null)
  const resizeFrameRef = useRef<number | null>(null)
  const latestRef = useRef<LatestLayout | null>(null)
  const formatTriggerRef = useRef<HTMLButtonElement | null>(null)
  const [readyStorageKey, setReadyStorageKey] = useState<string | undefined>()

  const originalColumns = useMemo(() => {
    const used = new Set<string>()
    return titles.map((title, index): RuntimeColumn => {
      const base = getColumnId(title, index)
      let id = base
      let suffix = 1
      while (used.has(id)) id = `${base}__${suffix++}`
      used.add(id)
      return { ...title, id }
    })
  }, [titles])
  const originalIds = useMemo(() => originalColumns.map(column => column.id), [originalColumns])
  const schemaSignature = JSON.stringify(originalColumns.map(column => [column.id, column.key, column.width, column.minWidth, column.maxWidth, column.draggable, column.resizable]))
  const storedLayout = readyStorageKey === columnStorageKey ? layout : EMPTY_LAYOUT
  const committedOrder = useMemo(() => reconcileOrder(originalIds, storedLayout.order), [originalIds, storedLayout])
  const currentColumnIds = useMemo(() => preview ? reconcileOrder(originalIds, preview) : committedOrder, [preview, committedOrder, originalIds])
  const columns = useMemo(() => {
    const byId = new Map(originalColumns.map(column => [column.id, column]))
    return currentColumnIds.map(id => {
      const column = byId.get(id)!
      return { ...column, displayFormat: storedLayout.formats.get(id) ?? column.displayFormat }
    })
  }, [currentColumnIds, originalColumns, storedLayout])
  /**
   * El tipo se infiere sin almacenarlo en el estado, así cambia con nuevos
   * datos aunque titles siga siendo el mismo array. Se calcula por id para que
   * reordenar columnas (preview de arrastre) no vuelva a muestrear los datos.
   */
  const dataTypeById = useMemo(() => new Map(originalColumns.map(column => [
    column.id,
    autoDetectColumnTypes ? inferColumnDataType(column, data) : column.dataType ?? 'unknown'
  ])), [autoDetectColumnTypes, data, originalColumns])

  const [titleWidths, setTitleWidths] = useState<ReadonlyMap<string, number>>(EMPTY_TITLE_WIDTHS)
  const titleSignature = JSON.stringify(originalColumns.map(column => [column.id, column.name]))

  // Real text width of every title, measured with the rendered header font (not with truncated DOM boxes).
  useLayoutEffect(() => {
    if (!header || typeof document === 'undefined') return
    let alive = true
    const measure = (): void => {
      const sample = containerRef.current?.querySelector<HTMLElement>(`.${styles.headerRow} .${styles.title}`)
      const context = document.createElement('canvas').getContext('2d')
      if (sample == null || context == null) return
      const style = window.getComputedStyle(sample)
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const spacing = Number.parseFloat(style.letterSpacing)
      const next = new Map<string, number>()
      for (const column of originalColumns) {
        const text = typeof column.name === 'string' ? column.name : ''
        const tracking = Number.isFinite(spacing) ? spacing * text.length : 0
        next.set(column.id, text === '' ? 0 : Math.ceil(context.measureText(text).width + tracking))
      }
      setTitleWidths(previous => sameTitleWidths(previous, next) ? previous : next)
    }
    measure()
    // Web fonts change the metrics once loaded.
    void document.fonts?.ready.then(() => { if (alive) measure() })
    return () => { alive = false }
    // originalColumns is read through titleSignature: only id/name changes require a new measure.
  }, [titleSignature, header])

  const headerFits = useMemo(() => new Map(columns.map(column => {
    const type = dataTypeById.get(column.id)
    return [column.id, headerFitWidths({
      titleWidth: titleWidths.get(column.id) ?? 0,
      justify: column.justify ?? 'flex-start',
      grip: enableColumnDrag && column.draggable !== false,
      sortable: isSortableColumn(column),
      format: enableColumnFormatting && Boolean(column.key) && (type === 'date' || type === 'datetime' || type === 'time')
    })]
  })), [columns, titleWidths, dataTypeById, enableColumnDrag, enableColumnFormatting])

  // The header's fit width is a floor for layout and manual resize; an explicit maxWidth still wins.
  const sizedColumns = useMemo(() => columns.map(column => {
    const fit = headerFits.get(column.id)?.compact ?? 0
    const cap = Math.min(column.maxWidth ?? Infinity, maxColumnWidth)
    const floor = Math.min(fit, cap)
    return floor > (column.minWidth ?? 0) ? { ...column, minWidth: floor } : column
  }), [columns, headerFits, maxColumnWidth])

  const columnWidthsPx = useMemo(() => calculateWidths(sizedColumns, viewportWidth, storedLayout.widths, minColumnWidth, maxColumnWidth), [sizedColumns, viewportWidth, storedLayout, minColumnWidth, maxColumnWidth])
  const isColumnDragging = dragOverlay !== null && !isColumnDropSettling
  const isColumnResizing = resizeActive

  useLayoutEffect(() => {
    latestRef.current = { columns, widths: columnWidthsPx, layout: storedLayout, committedOrder, min: minColumnWidth, max: maxColumnWidth, storageKey: columnStorageKey, onColumnsChange, onColumnDragStart, onColumnDragEnd }
  }, [columns, columnWidthsPx, storedLayout, committedOrder, minColumnWidth, maxColumnWidth, columnStorageKey, onColumnsChange, onColumnDragStart, onColumnDragEnd])

  useLayoutEffect(() => {
    const viewport = scrollRef.current
    if (!viewport) return
    const measure = () => {
      // Use the viewport, not the potentially overflowing table canvas.
      const width = Math.max(0, viewport.clientWidth - 2)
      if (width > 0) setViewportWidth(previous => previous === width ? previous : width)
    }
    measure()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    observer?.observe(viewport)
    window.addEventListener('resize', measure)
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure) }
  }, [])

  useLayoutEffect(() => {
    let next: LayoutState = { order: [], widths: new Map(), formats: new Map() }
    if (columnStorageKey) {
      try {
        const saved = JSON.parse(window.localStorage.getItem(columnStorageKey) ?? 'null')
        if (saved && typeof saved === 'object') {
          next = {
            order: Array.isArray(saved.order) ? saved.order.filter((id: unknown): id is string => typeof id === 'string') : [],
            widths: new Map(Object.entries(saved.widths ?? {}).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] > 0)),
            formats: new Map(Object.entries(saved.formats ?? {}).filter((entry): entry is [string, TableDateFormat] => isValidDateFormat(entry[1])))
          }
        }
      } catch { /* corrupted or inaccessible storage */ }
    }
    setLayout(next)
    setReadyStorageKey(columnStorageKey)
  }, [columnStorageKey])

  const persist = (next: LayoutState, ordered: RuntimeColumn[], widths: number[]) => {
    setLayout(next)
    const current = latestRef.current
    if (!current) return
    const allowed = new Set(ordered.map(column => column.id))
    if (current.storageKey) {
      try {
        window.localStorage.setItem(current.storageKey, JSON.stringify({
          order: next.order,
          widths: Object.fromEntries(Array.from(next.widths).filter(([id]) => allowed.has(id))),
          formats: Object.fromEntries(Array.from(next.formats).filter(([id]) => allowed.has(id)))
        }))
      } catch { /* storage quota / private mode */ }
    }
    current.onColumnsChange?.(ordered.map((column, index) => ({ ...column, width: `${widths[index]}px`, displayFormat: next.formats.get(column.id) ?? column.displayFormat })))
  }

  const captureFlip = () => {
    if (shouldReduceMotion()) return
    const elements: HTMLElement[] = Array.from(headerRefs.current.values())
    const viewport = scrollRef.current?.getBoundingClientRect()
    const rows = containerRef.current?.querySelectorAll<HTMLElement>('[data-table-body] > [role="row"]')
    if (viewport && rows) {
      for (const row of Array.from(rows)) {
        if (elements.length >= 240) break
        const rect = row.getBoundingClientRect()
        if (rect.bottom < Math.max(0, viewport.top) || rect.top > Math.min(window.innerHeight, viewport.bottom)) continue
        for (const child of Array.from(row.children)) {
          if (child instanceof HTMLElement && elements.length < 240) elements.push(child)
        }
      }
    }
    flipRef.current = new Map(elements.map(element => [element, element.getBoundingClientRect()]))
    animationRef.current.forEach(animation => animation.cancel())
    animationRef.current.clear()
  }

  useLayoutEffect(() => {
    if (restoreFocusRef.current) { headerRefs.current.get(restoreFocusRef.current)?.focus({ preventScroll: true }); restoreFocusRef.current = null }
    const previous = flipRef.current
    flipRef.current = null
    if (!previous || shouldReduceMotion()) return
    const source = gestureRef.current?.kind === 'drag' ? gestureRef.current.id : landingRef.current?.id
    previous.forEach((old, element) => {
      if (!element.isConnected || element.dataset.columnId === source || typeof element.animate !== 'function') return
      const next = element.getBoundingClientRect()
      const x = old.left - next.left
      if (Math.abs(x) < 0.5) return
      const animation = element.animate([{ transform: `translate3d(${x}px,0,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' })
      animationRef.current.set(element, animation)
      animation.onfinish = () => { if (animationRef.current.get(element) === animation) animationRef.current.delete(element) }
    })
  })

  const clearLanding = () => {
    // The landing effect cleanup cancels the animation in the commit that unmounts the overlay.
    // Cancelling here would paint a frame with the overlay back at the drop point.
    landingAnimationRef.current = null
    landingRef.current = null
    setIsColumnDropSettling(false)
    setDragOverlay(null)
  }

  useLayoutEffect(() => {
    if (!isColumnDropSettling || landingRef.current === null) return
    const landing = landingRef.current
    const overlay = dragOverlayRef.current
    const target = headerRefs.current.get(landing.id)
    if (overlay === null || target === undefined || shouldReduceMotion() || typeof overlay.animate !== 'function') { clearLanding(); return }
    // Destination = final slot of the dropped header, measured after the order commit.
    // The source header is excluded from FLIP, so its rect is already the resting one.
    const rect = target.getBoundingClientRect()
    const from = `translate3d(${landing.x}px,${landing.y}px,0) scale(1.025)`
    const to = `translate3d(${rect.left}px,${rect.top}px,0) scale(1)`
    const distance = Math.hypot(rect.left - landing.x, rect.top - landing.y)
    // Distance-based duration keeps short and long drops at a similar perceived speed.
    const duration = Math.round(clamp(160 + distance * 0.35, 180, 320))
    const easing = 'cubic-bezier(.2,.8,.2,1)'
    // Easing goes on the travel keyframe: as a timing option it would warp the offsets.
    const crossFade = 0.78
    const animation = overlay.animate([
      { transform: from, width: `${overlay.offsetWidth}px`, height: `${overlay.offsetHeight}px`, opacity: 1, offset: 0, easing },
      { transform: to, width: `${rect.width}px`, height: `${rect.height}px`, opacity: 1, offset: crossFade },
      { transform: to, width: `${rect.width}px`, height: `${rect.height}px`, opacity: 0, offset: 1 }
    ], { duration, fill: 'forwards' })
    // The real content stays hidden during the trip and shows under the still opaque overlay on arrival,
    // so the fade never dips. Without fill, each child returns to its own CSS opacity (the grip rests at 0).
    const contentAnimations = Array.from(target.children)
      .filter((child): child is HTMLElement => child instanceof HTMLElement && typeof child.animate === 'function')
      .map(child => child.animate([{ opacity: 0 }, { opacity: 0 }], { duration: duration * crossFade }))
    landingAnimationRef.current = animation
    animation.onfinish = () => { if (landingAnimationRef.current === animation) clearLanding() }
    return (): void => {
      animation.onfinish = null
      animation.cancel()
      contentAnimations.forEach(item => item.cancel())
      if (landingAnimationRef.current === animation) landingAnimationRef.current = null
    }
  }, [isColumnDropSettling])

  const paintResize = (widths: number[]) => {
    const canvas = containerRef.current
    if (!canvas) return
    canvas.style.setProperty('--table-grid-template', widths.map(width => `${width}px`).join(' '))
    canvas.style.width = `${widths.reduce((sum, width) => sum + width, 0)}px`
  }

  const updateGesture = (gesture: Gesture, timestamp: number, autoScroll: boolean) => {
    const viewport = scrollRef.current
    if (!viewport || gestureRef.current !== gesture) return
    if (gesture.kind === 'resize') {
      const delta = gesture.x - gesture.startX + viewport.scrollLeft - gesture.startScroll
      gesture.nextWidths = resizePair(gesture.columns, gesture.widths, gesture.index, delta, gesture.min, gesture.max)
      paintResize(gesture.nextWidths)
      return
    }
    if (!gesture.started) {
      if (Math.abs(gesture.x - gesture.startX) < 5) return
      gesture.started = true
      setDragOverlay({ columnId: gesture.id, width: gesture.widths[gesture.index], height: gesture.height, left: gesture.x - gesture.grabX, top: gesture.y - gesture.grabY })
      setAnnouncement(`Moviendo ${gesture.columns[gesture.index].name ?? ''}`)
      latestRef.current?.onColumnDragStart?.({ columnId: gesture.id, index: gesture.index })
    }
    if (autoScroll) {
      const rect = viewport.getBoundingClientRect()
      const velocity = gesture.y >= rect.top - 48 && gesture.y <= rect.bottom + 48 ? edgeVelocity(gesture.x, rect.left, rect.right) : 0
      const elapsed = gesture.timestamp === null ? 16 : clamp(timestamp - gesture.timestamp, 0, 32)
      gesture.timestamp = timestamp
      // Fractional accumulation avoids stalling at slow edge speeds.
      const before = viewport.scrollLeft
      const desired = gesture.scrollRemainder + velocity * elapsed / 16
      const step = Math.trunc(desired)
      if (step) viewport.scrollLeft += step
      gesture.scrollRemainder = viewport.scrollLeft - before === step ? desired - step : 0
    }
    const x = gesture.x - gesture.grabX
    const y = gesture.y - gesture.grabY
    if (dragOverlayRef.current) dragOverlayRef.current.style.transform = `translate3d(${x}px,${y}px,0) scale(${shouldReduceMotion() ? 1 : 1.025})`
    // Stable original content geometry. No getBoundingClientRect() of animated headers.
    const center = gesture.center + gesture.x - gesture.startX + viewport.scrollLeft - gesture.startScroll
    const target = collisionIndex(gesture.columns, gesture.widths, gesture.index, gesture.target, center)
    if (target !== gesture.target) {
      captureFlip()
      gesture.target = target
      setPreview(moveItem(gesture.columns.map(column => column.id), gesture.index, target))
      setAnnouncement(`${gesture.columns[gesture.index].name}, posición ${target + 1} de ${gesture.columns.length}`)
    }
  }

  const finishGesture = (gesture: Gesture, cancel: boolean, animate = true) => {
    if (gestureRef.current !== gesture) return
    if (!cancel) updateGesture(gesture, performance.now(), false) // flush the actual pointerup position
    gestureRef.current = null
    gesture.cleanup()
    const current = latestRef.current
    if (!current) return
    if (gesture.kind === 'resize') {
      setResizeActive(false)
      if (!cancel && !sameOrder(gesture.widths, gesture.nextWidths)) {
        const overrides = new Map(current.layout.widths)
        for (const index of [gesture.index, gesture.index + 1]) overrides.set(gesture.columns[index].id, gesture.nextWidths[index])
        // Commit the measured pair; other columns keep responsive units.
        const next = { ...current.layout, order: current.committedOrder, widths: overrides }
        paintResize(gesture.nextWidths)
        persist(next, gesture.columns, gesture.nextWidths)
        suppressNextClick()
        setAnnouncement(`Ancho de ${gesture.columns[gesture.index].name}: ${gesture.nextWidths[gesture.index]} píxeles`)
      } else paintResize(current.widths)
      return
    }
    if (gesture.started && cancel && gesture.target !== gesture.index) captureFlip()
    setPreview(null)
    if (!cancel && gesture.started && gesture.target !== gesture.index) {
      const ordered = moveItem(gesture.columns, gesture.index, gesture.target)
      const widths = moveItem(gesture.widths, gesture.index, gesture.target)
      persist({ ...current.layout, order: ordered.map(column => column.id) }, ordered, widths)
    }
    if (gesture.started) {
      if (!cancel) suppressNextClick()
      current.onColumnDragEnd?.({ columnId: gesture.id, index: gesture.index, to: cancel ? gesture.index : gesture.target, cancelled: cancel })
      if (animate) restoreFocusRef.current = gesture.id
      setAnnouncement(cancel ? 'Movimiento cancelado' : `${gesture.columns[gesture.index].name}, posición ${gesture.target + 1}`)
      if (animate && dragOverlayRef.current && !shouldReduceMotion()) {
        landingRef.current = { id: gesture.id, x: gesture.x - gesture.grabX, y: gesture.y - gesture.grabY }
        setIsColumnDropSettling(true)
      } else clearLanding()
    }
  }

  const bindGesture = (gesture: Gesture): boolean => {
    const capture = containerRef.current
    if (!capture) return false
    gestureRef.current = gesture
    const body = document.body
    const previousCursor = body.style.cursor
    const previousSelect = body.style.userSelect
    // Safari still needs the prefixed property to block text selection while dragging.
    const previousWebkitSelect = body.style.getPropertyValue('-webkit-user-select')
    body.style.cursor = gesture.kind === 'resize' ? 'col-resize' : 'grabbing'
    body.style.userSelect = 'none'
    body.style.setProperty('-webkit-user-select', 'none')
    try { window.getSelection()?.removeAllRanges() } catch { /* selection API unavailable */ }
    const tick = (timestamp: number) => {
      resizeFrameRef.current = null
      if (gestureRef.current !== gesture) return
      updateGesture(gesture, timestamp, true)
      if (gesture.kind === 'drag' && gesture.started) resizeFrameRef.current = requestAnimationFrame(tick)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerId !== gesture.pointerId) return
      gesture.x = event.clientX; gesture.y = event.clientY
      if (resizeFrameRef.current === null) resizeFrameRef.current = requestAnimationFrame(tick)
    }
    const up = (event: PointerEvent) => {
      if (event.pointerId !== gesture.pointerId) return
      gesture.x = event.clientX; gesture.y = event.clientY
      finishGesture(gesture, false)
    }
    const cancel = (event: PointerEvent) => { if (event.pointerId === gesture.pointerId) finishGesture(gesture, true) }
    const blur = () => finishGesture(gesture, true, false)
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); finishGesture(gesture, true) } }
    const visibility = () => { if (document.hidden) blur() }
    // A context menu (right click / long press) steals the pointer without pointerup.
    const contextMenu = (): void => finishGesture(gesture, true, false)
    // Images/links inside headers would start a native HTML5 drag and fire pointercancel.
    const nativeDrag = (event: DragEvent): void => event.preventDefault()
    gesture.cleanup = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      capture.removeEventListener('lostpointercapture', cancel)
      window.removeEventListener('blur', blur)
      window.removeEventListener('keydown', key)
      window.removeEventListener('contextmenu', contextMenu)
      window.removeEventListener('dragstart', nativeDrag, true)
      document.removeEventListener('visibilitychange', visibility)
      if (resizeFrameRef.current !== null) cancelAnimationFrame(resizeFrameRef.current)
      resizeFrameRef.current = null
      try { if (capture.hasPointerCapture?.(gesture.pointerId)) capture.releasePointerCapture(gesture.pointerId) } catch { /* capture already lost */ }
      body.style.cursor = previousCursor
      body.style.userSelect = previousSelect
      if (previousWebkitSelect !== '') body.style.setProperty('-webkit-user-select', previousWebkitSelect)
      else body.style.removeProperty('-webkit-user-select')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    capture.addEventListener('lostpointercapture', cancel)
    window.addEventListener('blur', blur)
    window.addEventListener('keydown', key)
    window.addEventListener('contextmenu', contextMenu)
    window.addEventListener('dragstart', nativeDrag, true)
    document.addEventListener('visibilitychange', visibility)
    try { capture.setPointerCapture?.(gesture.pointerId) } catch { /* window listeners still work */ }
    return true
  }

  const handleHeaderPointerDown = (event: React.PointerEvent<HTMLDivElement>, index: number) => {
    if (!enableColumnDrag || gestureRef.current || !event.isPrimary || event.button !== 0) return
    const target = event.target
    if (!(target instanceof Element)) return
    if (target.closest('button,input,textarea,select,option,a,[contenteditable]:not([contenteditable="false"]),[data-table-drag-ignore],[data-table-resize]')) return
    if (event.pointerType === 'touch' && !target.closest('[data-table-drag-handle]')) return
    if (columns[index]?.draggable === false || !columns[index] || !scrollRef.current) return
    // A quick second drag must not be swallowed by the previous drop animation.
    if (isColumnDropSettling || landingRef.current !== null) clearLanding()
    animationRef.current.forEach(animation => animation.cancel())
    animationRef.current.clear()
    const rect = event.currentTarget.getBoundingClientRect()
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    setFormatMenu(null)
    bindGesture({ kind: 'drag', pointerId: event.pointerId, id: columns[index].id, index, target: index, columns: [...columns], widths: [...columnWidthsPx], startX: event.clientX, x: event.clientX, y: event.clientY, startScroll: scrollRef.current.scrollLeft, center: columnCenters(columnWidthsPx)[index], grabX: event.clientX - rect.left, grabY: event.clientY - rect.top, height: rect.height, started: false, timestamp: null, scrollRemainder: 0, cleanup: () => {} })
  }

  const handleResizeStart = (event: React.PointerEvent<HTMLDivElement>, index: number) => {
    if (!enableColumnResize || gestureRef.current || !event.isPrimary || event.button !== 0 || !scrollRef.current) return
    if (!columns[index + 1] || columns[index].resizable === false || columns[index + 1].resizable === false) return
    event.preventDefault(); event.stopPropagation()
    if (isColumnDropSettling || landingRef.current !== null) clearLanding()
    setFormatMenu(null)
    // Only flag resizing once listeners are bound, otherwise the class could stay stuck.
    if (bindGesture({ kind: 'resize', pointerId: event.pointerId, index, columns: [...sizedColumns], widths: [...columnWidthsPx], nextWidths: [...columnWidthsPx], startX: event.clientX, x: event.clientX, y: event.clientY, startScroll: scrollRef.current.scrollLeft, min: minColumnWidth, max: maxColumnWidth, cleanup: () => {} })) setResizeActive(true)
  }

  /** Double click on a resizer: drop the pair's manual widths and return to the declared ones. */
  const resetColumnPairWidth = (index: number): void => {
    if (!enableColumnResize || gestureRef.current !== null || index + 1 >= columns.length) return
    const ids = [columns[index].id, columns[index + 1].id]
    if (!ids.some(id => storedLayout.widths.has(id))) return
    const overrides = new Map(storedLayout.widths)
    ids.forEach(id => overrides.delete(id))
    const widths = calculateWidths(sizedColumns, viewportWidth, overrides, minColumnWidth, maxColumnWidth)
    persist({ ...storedLayout, order: committedOrder, widths: overrides }, columns, widths)
    setAnnouncement(`Ancho de ${columns[index].name ?? ''} restablecido`)
  }

  // Cancel transactions if their schema, viewport or permissions change during a gesture.
  useLayoutEffect(() => {
    const gesture = gestureRef.current
    if (gesture) finishGesture(gesture, true, false)
    if (landingRef.current) clearLanding()
    // Only structural changes invalidate a gesture; rerenders do not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schemaSignature, viewportWidth, columnStorageKey, minColumnWidth, maxColumnWidth, enableColumnDrag, enableColumnResize, header])

  useLayoutEffect(() => () => {
    gestureRef.current?.cleanup()
    gestureRef.current = null
    animationRef.current.forEach(animation => animation.cancel())
    animationRef.current.clear()
    landingAnimationRef.current?.cancel()
  }, [])

  const applyColumnMove = (from: number, to: number) => {
    if (!enableColumnDrag || gestureRef.current || isColumnDropSettling || !canMove(columns, from, to)) return false
    captureFlip()
    restoreFocusRef.current = columns[from].id
    const ordered = moveItem(columns, from, to)
    persist({ ...storedLayout, order: ordered.map(column => column.id) }, ordered, moveItem(columnWidthsPx, from, to))
    setAnnouncement(`${columns[from].name}, posición ${to + 1}`)
    return true
  }
  const keyboardResize = (index: number, delta: number) => {
    if (!enableColumnResize || gestureRef.current || isColumnDropSettling) return
    const widths = resizePair(columns, columnWidthsPx, index, delta, minColumnWidth, maxColumnWidth)
    if (sameOrder(widths, columnWidthsPx)) return
    const overrides = new Map(storedLayout.widths)
    overrides.set(columns[index].id, widths[index]); overrides.set(columns[index + 1].id, widths[index + 1])
    persist({ ...storedLayout, order: committedOrder, widths: overrides }, columns, widths)
    setAnnouncement(`Ancho de ${columns[index].name}: ${widths[index]} píxeles`)
  }

  const setSortDirection = useCallback(
    (
      column: RuntimeColumn,
      direction: SortDirection,
      shiftPressed = false
    ) => {
      if (
        !column.key ||
        column.sortable === false ||
        !(column.sortable === true || column.arrow === true)
      ) {
        return
      }

      const nextItem: TableSortChange = {
        id: column.id,
        key: column.key,
        direction
      }

      setSortState(previous => {
        if (!multiColumnSort || !shiftPressed) {
          return [nextItem]
        }

        const exists = previous.some(item => item.id === column.id)
        return exists ? previous.map(item => item.id === column.id ? nextItem : item) : [...previous, nextItem]
      })
    },
    [multiColumnSort]
  )

  const toggleSort = useCallback(
    (
      column: RuntimeColumn,
      shiftPressed = false
    ) => {
      if (!column.key || column.sortable === false || !(column.sortable === true || column.arrow === true)) return

      const current = sortState.find(
        item => item.id === column.id
      )

      if (!current) {
        setSortDirection(column, 0, shiftPressed)
        return
      }

      if (current.direction === 0) {
        setSortDirection(column, 1, shiftPressed)
        return
      }

      setSortState(previous =>
        previous.filter(item => item.id !== column.id)
      )
    },
    [
      setSortDirection,
      sortState
    ]
  )

  const sortCallbackRef = useRef(onSortChange)
  useLayoutEffect(() => { sortCallbackRef.current = onSortChange }, [onSortChange])
  useEffect(() => {
    setSortState(previous => {
      const next = previous.filter(item => originalColumns.some(column => column.id === item.id && column.key === item.key && column.sortable !== false && (column.sortable === true || column.arrow === true)))
      return next.length === previous.length ? previous : next
    })
  }, [originalColumns])
  useEffect(() => {
    if (sort === undefined) return
    const same = (current: TableSortChange[]): boolean => current.length === sort.length && current.every((item, index) => item.id === sort[index].id && item.direction === sort[index].direction)
    setSortState(current => same(current) ? current : sort.map(item => ({ ...item })))
  }, [sort])
  useEffect(() => { sortCallbackRef.current?.(sortState.map(item => ({ ...item }))) }, [sortState])

  const comparator = useMemo(() => {
    if (sortState.length === 0) return null

    const temporal = new Set(sortState.filter(descriptor => {
      const column = originalColumns.find(item => item.id === descriptor.id)
      if (!column) return false
      const type = autoDetectColumnTypes ? inferColumnDataType(column, data) : column.dataType
      return type === 'date' || type === 'datetime' || type === 'time'
    }).map(item => item.id))
    return (first: any, second: any): number => {
      for (const descriptor of sortState) {
        const a = resolvePath(first, descriptor.key)
        const b = resolvePath(second, descriptor.key)
        const result = compareValues(
          temporal.has(descriptor.id) ? parseTemporalValue(a) : a,
          temporal.has(descriptor.id) ? parseTemporalValue(b) : b,
          descriptor.direction
        )

        if (result !== 0) return result
      }

      return 0
    }
  }, [sortState, originalColumns, data, autoDetectColumnTypes])

  const indexFirstElem = pageOffset(pagination)
  const serverPagination = pagination?.mode === 'server'
  const processed = useMemo(() => paginateRows(Array.isArray(data) ? data : EMPTY_DATA, pagination, comparator), [comparator, data, pagination])

  const effectiveColumns = useMemo(() => {
    return columns.map((column, index) => ({
      ...column,
      dataType: dataTypeById.get(column.id) ?? 'unknown',
      width:
        columnWidthsPx.length === columns.length
          ? `${Math.round(
              columnWidthsPx[index] ?? minColumnWidth
            )}px`
          : column.width ?? '1fr'
    }))
  }, [
    columnWidthsPx,
    columns,
    dataTypeById,
    minColumnWidth
  ])

  // Order-independent: a drag preview must not reformat every row.
  const formatTargets = useMemo(() => {
    if (!enableColumnFormatting) return []
    return originalColumns.flatMap(column => {
      const displayFormat = storedLayout.formats.get(column.id) ?? column.displayFormat
      const dataType = dataTypeById.get(column.id)
      const temporal = dataType === 'date' || dataType === 'datetime' || dataType === 'time'
      return column.key != null && column.key !== '' && temporal && displayFormat != null && displayFormat !== 'auto'
        ? [{ key: column.key, displayFormat }]
        : []
    })
  }, [dataTypeById, enableColumnFormatting, originalColumns, storedLayout])

  const formattedProcessed = useMemo(() => {
    if (formatTargets.length === 0) return processed

    return processed.map(row => {
      let nextRow = row

      formatTargets.forEach(({ key, displayFormat }) => {
        const rawValue = resolvePath(row, key)
        const formattedValue = formatTemporalValue(
          rawValue,
          displayFormat,
          dateFormatter
        )

        if (formattedValue !== rawValue) {
          nextRow = setPathValue(
            nextRow,
            key,
            formattedValue
          )
        }
      })

      return nextRow
    })
  }, [
    dateFormatter,
    formatTargets,
    processed
  ])

  const gridTemplateColumns = columnWidthsPx.map(width => `${width}px`).join(' ')
  const tableWidth = columnWidthsPx.reduce((sum, width) => sum + width, 0)

  /**
   * Legacy renderers get original order; per-id widths do not depend on the
   * visual order, so this signature stays stable while a drag preview moves.
   */
  const originalOrderSignature = useMemo(() => {
    const byId = new Map(effectiveColumns.map(column => [column.id, column]))
    return JSON.stringify(originalIds.map(id => {
      const column = byId.get(id)
      return [id, column?.width, column?.dataType, column?.displayFormat]
    }))
  }, [effectiveColumns, originalIds])
  const originalOrderTitles = useMemo(() => {
    const byId = new Map(effectiveColumns.map(column => [column.id, column]))
    return originalIds.map(id => byId.get(id)!)
    // Recompute only when the per-id content changes, not on reorder.
  }, [originalOrderSignature, originalColumns])

  const bodyTitles = reorderBodyChildren ? originalOrderTitles : effectiveColumns
  const rawBody = useMemo(
    () => renderBody(formattedProcessed, bodyTitles, indexFirstElem),
    [bodyTitles, formattedProcessed, indexFirstElem, renderBody]
  )

  const renderedBody = useMemo(() => {
    const result = rawBody
    if (!reorderBodyChildren || !Array.isArray(result)) return result
    const originalIndexById = new Map(originalIds.map((id, index) => [id, index]))
    return result.map(rowElement => {
      if (!React.isValidElement(rowElement)) return rowElement
      const props = rowElement.props as { children?: React.ReactNode }
      // Children.forEach preserves null/boolean slots unlike Children.toArray.
      const children: React.ReactNode[] = []
      React.Children.forEach(props.children, child => children.push(child))
      if (children.length !== originalIds.length) return rowElement
      const ordered = currentColumnIds.map((id, visualIndex) => {
        const child = children[originalIndexById.get(id)!]
        if (!React.isValidElement(child)) return child
        if (child.type === TableCell) return React.cloneElement(child as React.ReactElement<React.ComponentProps<typeof TableCell>>, { key: id, col: visualIndex })
        return React.cloneElement(child, { key: id })
      })
      return React.cloneElement(rowElement, undefined, ordered)
    })
  }, [rawBody, originalIds, currentColumnIds, reorderBodyChildren])

  const focusHeader = (index: number) => {
    const id = columns[index]?.id
    if (id) headerRefs.current.get(id)?.focus()
  }
  const handleHeaderKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, index: number) => {
    if (!enableKeyboardNav || event.target !== event.currentTarget || gestureRef.current) return
    const column = columns[index]
    if (!column) return
    const arrow = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (arrow && (event.altKey || event.metaKey)) {
      event.preventDefault()
      if (event.shiftKey) keyboardResize(index, arrow * 12)
      else applyColumnMove(index, index + arrow)
      return
    }
    if (arrow) { event.preventDefault(); focusHeader(index + arrow); return }
    if ((event.key === 'Enter' || event.key === ' ') && column.key && column.sortable !== false && (column.arrow || column.sortable)) {
      event.preventDefault(); toggleSort(column, event.shiftKey)
    }
  }
  const handleTableKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!enableKeyboardNav || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    const target = event.target
    if (!(target instanceof HTMLElement) || !target.matches('[data-table-cell]')) return
    const row = target.closest('[role="row"]')
    if (!row) return
    const rows = Array.from(containerRef.current?.querySelectorAll('[data-table-body] [role="row"]') ?? [])
    const cells = Array.from(row.querySelectorAll<HTMLElement>('[data-table-cell]'))
    const index = cells.indexOf(target)
    if (index < 0) return
    let next: HTMLElement | undefined
    if (event.key === 'ArrowLeft') next = cells[index - 1]
    else if (event.key === 'ArrowRight') next = cells[index + 1]
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const rowIndex = rows.indexOf(row)
      const nextRow = rows[rowIndex + (event.key === 'ArrowUp' ? -1 : 1)]
      next = nextRow?.querySelectorAll<HTMLElement>('[data-table-cell]')[index]
    }
    if (next) { event.preventDefault(); next.focus() }
  }

  const openFormatMenu = useCallback(
    (
      event: React.MouseEvent<HTMLButtonElement>,
      columnId: string
    ) => {
      event.preventDefault()
      event.stopPropagation()

      formatTriggerRef.current = event.currentTarget
      const rect = event.currentTarget.getBoundingClientRect()
      const menuWidth = 248
      const margin = 8

      setFormatMenu({
        columnId,
        top: rect.bottom + 8,
        left: Math.max(margin, Math.min(
          rect.left,
          Math.max(
            margin,
            window.innerWidth - menuWidth - margin
          )
        ))
      })
    },
    []
  )

  const setColumnFormat = (column: RuntimeColumn, format: TableDateFormat) => {
    if (!column.key || gestureRef.current || !isValidDateFormat(format)) return
    const formats = new Map(storedLayout.formats)
    formats.set(column.id, format)
    persist({ ...storedLayout, order: committedOrder, formats }, columns, columnWidthsPx)
    setFormatMenu(null)
    formatTriggerRef.current?.focus({ preventScroll: true })
    onColumnFormatChange?.({ id: column.id, key: column.key, dataType: column.dataType ?? inferColumnDataType(column, data), format })
  }

  useLayoutEffect(() => {
    if (!formatMenu || !formatMenuRef.current) return
    const menu = formatMenuRef.current
    const trigger = formatTriggerRef.current?.getBoundingClientRect()
    if (!trigger) return
    const height = menu.getBoundingClientRect().height
    const top = trigger.bottom + 8 + height <= window.innerHeight - 8 ? trigger.bottom + 8 : Math.max(8, trigger.top - height - 8)
    menu.style.top = `${Math.min(top, Math.max(8, window.innerHeight - height - 8))}px`
    menu.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
  }, [formatMenu])

  useEffect(() => {
    if (!formatMenu) return

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null

      if (
        target &&
        formatMenuRef.current?.contains(target)
      ) {
        return
      }

      setFormatMenu(null)
    }

    const onScroll = (event: Event) => { if (!(event.target instanceof Node) || !formatMenuRef.current?.contains(event.target)) setFormatMenu(null) }
    // A touch keyboard opening or closing only changes the height: keep the menu open.
    const openWidth = window.innerWidth
    const onResize = () => { if (window.innerWidth !== openWidth) setFormatMenu(null) }

    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [formatMenu])

  useLayoutEffect(() => {
    const gesture = gestureRef.current
    const overlay = dragOverlayRef.current
    if (gesture?.kind === 'drag' && gesture.started && overlay) {
      overlay.style.transform = `translate3d(${gesture.x - gesture.grabX}px,${gesture.y - gesture.grabY}px,0) scale(${shouldReduceMotion() ? 1 : 1.025})`
    }
  }, [dragOverlay])

  const activeFormatColumn = formatMenu
    ? effectiveColumns.find(
      column => column.id === formatMenu.columnId
    )
    : null

  const activeDragColumn = dragOverlay
    ? columns.find(
      column => column.id === dragOverlay.columnId
    )
    : null

  const renderFormatMenu = () => {
    if (
      !formatMenu ||
      !activeFormatColumn ||
      !document?.body
    ) {
      return null
    }

    const currentFormat =
      activeFormatColumn.displayFormat ?? 'auto'

    return createPortal(
      <div
        ref={formatMenuRef}
        className={styles.formatMenu}
        style={{
          top: formatMenu.top,
          left: formatMenu.left
          // z-index comes from .formatMenu: it must stay above any AwesomeModal layer.
        }}

        onKeyDown={event => {
          const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'))
          const index = items.indexOf(document.activeElement as HTMLButtonElement)
          if (event.key === 'Escape') { event.preventDefault(); setFormatMenu(null); formatTriggerRef.current?.focus(); return }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
            event.preventDefault()
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
            items[next]?.focus()
          }
        }}
        role='menu'
        aria-label={`Formato de ${activeFormatColumn.name}`}
        data-table-drag-ignore
        onPointerDown={event => {
          event.stopPropagation()
        }}
      >
        <div className={styles.formatMenuHeader}>
          <strong>Formato</strong>
          <span>{activeFormatColumn.name}</span>
        </div>

        <div className={styles.formatMenuOptions}>
          {DATE_FORMATS.map(option => {
            const selected = currentFormat === option.value

            return (
              <button
                key={option.value}
                type='button'
                role='menuitemradio'
                aria-checked={selected}
                className={`${styles.formatMenuOption}${
                  selected
                    ? ` ${styles.formatMenuOptionActive}`
                    : ''
                }`}
                onClick={event => {
                  event.preventDefault()
                  event.stopPropagation()
                  setColumnFormat(
                    activeFormatColumn,
                    option.value
                  )
                }}
              >
                <span className={styles.formatMenuOptionText}>
                  <span>{option.label}</span>
                  <small>{option.description}</small>
                </span>
                {selected && (
                  <span
                    className={styles.formatMenuCheck}
                    aria-hidden='true'
                  >
                    <Icon
                    icon='IconMiniCheck'
                    color={getGlobalStyle('--color-icons-primary')}
                    size={15}
                     />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>,
      document.body
    )
  }

  return (
    <div
      className={[
        styles.tableOuter,
        stickyFirstColumn ? styles.stickyFirstColumn : '',
        bordered ? '' : styles.borderless,
        className ?? '',
        isColumnDragging
          ? styles.columnDragging
          : '',
        isColumnResizing
          ? styles.columnResizing
          : ''
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        ref={scrollRef}
        className={styles.tableInner}
      >
        <div
          ref={containerRef}
          className={styles.tableCanvas}
          onKeyDown={handleTableKeyDown}
          role='grid'
          aria-colcount={columns.length}
          aria-busy={loading}
          aria-rowcount={serverPagination ? undefined : (Array.isArray(data) ? data.length : 0) + (header ? 1 : 0)}
          style={{
            width:
              tableWidth != null
                ? `${tableWidth}px`
                : '100%',
            minWidth: 'calc(100% - 2px)',
            '--table-grid-template':
              gridTemplateColumns
          } as React.CSSProperties}
        >
          {header && (
            <div
              className={`${styles.headerRow} ${styles.gridRow}`}
              role='row'
              onDragStart={event => event.preventDefault()}

            >
              {effectiveColumns.map(
                (column, index) => {
                  const sort = sortState.find(
                    item => item.id === column.id
                  )

                  const sortable = isSortableColumn(column)
                  const fit = headerFits.get(column.id)
                  // Centered titles stay on the axis only when both control reserves fit.
                  const headerFit = fit !== undefined && (columnWidthsPx[index] ?? 0) >= fit.mirror ? 'mirror' : 'compact'

                  const isDragSource = isColumnDragging && dragOverlay?.columnId === column.id
                  const isDropSettling = isColumnDropSettling && dragOverlay?.columnId === column.id

                  const isTemporalColumn =
                    column.dataType === 'date' ||
                    column.dataType === 'datetime' ||
                    column.dataType === 'time'

                  return (
                    <div
                      key={column.id}
                      ref={element => {
                        if (element) {
                          headerRefs.current.set(
                            column.id,
                            element
                          )
                        } else {
                          headerRefs.current.delete(column.id)
                        }
                      }}
                      className={[
                        styles.section__content,
                        isDragSource
                          ? styles.columnDragSource
                          : '',
                        isDropSettling
                          ? styles.columnDropSettling
                          : ''
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={{
                        justifyContent:
                          column.justify ??
                          'flex-start',
                        backgroundColor:
                          bgRow,
                        cursor:
                          pointer
                            ? 'pointer'
                            : enableColumnDrag &&
                                column.draggable !== false
                              ? isColumnDragging
                                ? 'grabbing'
                                : 'grab'
                              : 'default'
                      }}
                      data-col-index={index}
                      data-column-id={column.id}
                      data-justify={column.justify ?? 'flex-start'}
                      data-header-fit={headerFit}
                      role='columnheader'
                      aria-colindex={index + 1}
                      aria-label={
                        column.name
                          ? `${column.name} column`
                          : `Column ${index + 1}`
                      }
                      data-dragging={
                        isDragSource ? 'true' : undefined
                      }
                      aria-sort={sort && sortState[0]?.id === column.id ? (sort.direction === 0 ? 'ascending' : 'descending') : undefined}
                      tabIndex={0}
                      onKeyDown={event =>
                        handleHeaderKeyDown(
                          event,
                          index
                        )
                      }
                      onPointerDown={event =>
                        handleHeaderPointerDown(
                          event,
                          index
                        )
                      }

                    >
                      {enableColumnDrag &&
                        column.draggable !== false && (
                          <span
                            className={styles.dragHandle}
                            data-table-drag-handle
                            aria-hidden='true'
                          >
                            <i />
                            <i />
                            <i />
                          </span>
                      )}

                      <div className={styles.headerMain}>
                        <div className={styles.titleZone}>
                          <span
                            className={styles.title}
                            title={column.name}
                          >
                            {column.name}
                          </span>

                          {checkbox && index === 0 && handleCheckedAll && (
                            <input type='checkbox' aria-label='Seleccionar todas las filas' data-table-drag-ignore onChange={event => handleCheckedAll(event.target.checked)} />
                          )}
                          {column.render != null && (
                            <span
                              className={styles.customTitleContent}
                            >
                              {column.render()}
                            </span>
                          )}
                        </div>

                        <div className={styles.headerActions}>
                          {sortable && (
                            <div
                              className={`${styles.sortControls}${sort ? ` ${styles.sortControlsActive}` : ''}`}
                              data-table-drag-ignore
                            >
                              <button
                                type='button'
                                className={`${styles.sortButton}${sort?.direction === 0 ? ` ${styles.sortButtonActive}` : ''}`}
                                aria-label={`Ordenar ${column.name} ascendente`}
                                aria-pressed={
                                  sort?.direction === 0
                                }
                                onClick={event => {
                                  event.stopPropagation()
                                  setSortDirection(
                                    column,
                                    0,
                                    event.shiftKey
                                  )
                                }}
                              >
                                <Icon
                                  icon='IconArrowTop'
                                  color={
                                    sort?.direction === 0
                                      ? getGlobalStyle(
                                        '--color-icons-black'
                                      )
                                      : getGlobalStyle(
                                        '--color-icons-gray-light'
                                      )
                                  }
                                  size={14}
                                />
                              </button>

                              <button
                                type='button'
                                className={`${styles.sortButton}${sort?.direction === 1 ? ` ${styles.sortButtonActive}` : ''}`}
                                aria-label={`Ordenar ${column.name} descendente`}
                                aria-pressed={
                                  sort?.direction === 1
                                }
                                onClick={event => {
                                  event.stopPropagation()
                                  setSortDirection(
                                    column,
                                    1,
                                    event.shiftKey
                                  )
                                }}
                              >
                                <Icon
                                  icon='IconArrowBottom'
                                  color={
                                    sort?.direction === 1
                                      ? getGlobalStyle(
                                        '--color-icons-black'
                                      )
                                      : getGlobalStyle(
                                        '--color-icons-gray-light'
                                      )
                                  }
                                  size={14}
                                />
                              </button>

                              {multiColumnSort && (
                                <span
                                  className={`${styles.sortPrioritySlot}${
                                    sort && sortState.length > 1
                                      ? ` ${styles.sortPriorityVisible}`
                                      : ''
                                  }`}
                                  aria-hidden={!(sort && sortState.length > 1)}
                                  aria-label={
                                    sort && sortState.length > 1
                                      ? `Prioridad de orden ${sortState.findIndex(item => item.id === column.id) + 1}`
                                      : undefined
                                  }
                                >
                                  {sort && sortState.length > 1
                                    ? sortState.findIndex(item => item.id === column.id) + 1
                                    : ''}
                                </span>
                              )}
                            </div>
                          )}

                          {enableColumnFormatting &&
                            isTemporalColumn &&
                            column.key && (
                              <button
                                type='button'
                                className={`${styles.formatButton}${column.displayFormat && column.displayFormat !== 'auto' ? ` ${styles.formatButtonActive}` : ''}`}
                                aria-label={`Cambiar formato de ${column.name}`}
                                aria-haspopup='menu'
                                aria-expanded={
                                  formatMenu?.columnId ===
                                  column.id
                                }
                                data-table-drag-ignore
                                onClick={event =>
                                  openFormatMenu(
                                    event,
                                    column.id
                                  )
                                }
                              >
                                ⋮
                              </button>
                          )}
                        </div>
                      </div>

                      {enableColumnResize &&
                        index < columns.length - 1 &&
                        column.resizable !== false &&
                        columns[index + 1]?.resizable !== false && (
                          <div
                            role='separator'
                            aria-orientation='vertical'
                            aria-label={`Cambiar ancho de ${column.name || `columna ${index + 1}`}`}
                            className={styles.resizer}
                            data-table-resize
                            onPointerDown={event =>
                              handleResizeStart(
                                event,
                                index
                              )
                            }
                            onDoubleClick={event => {
                              event.preventDefault(); event.stopPropagation(); resetColumnPairWidth(index)
                            }}
                            tabIndex={enableKeyboardNav ? 0 : -1}
                            aria-valuemin={Math.max(minColumnWidth, column.minWidth ?? minColumnWidth)}
                            aria-valuemax={Math.max(Math.max(minColumnWidth, column.minWidth ?? minColumnWidth), Math.min(maxColumnWidth, column.maxWidth ?? maxColumnWidth))}
                            aria-valuenow={columnWidthsPx[index]}
                            onKeyDown={event => {
                              if (enableKeyboardNav && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
                                event.preventDefault(); event.stopPropagation(); keyboardResize(index, event.key === 'ArrowLeft' ? -12 : 12)
                              }
                            }}
                          />
                      )}
                    </div>
                  )
                }
              )}
            </div>
          )}

          <div className={styles.body} data-table-body role='rowgroup'>
            {renderedBody}
          </div>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        dragOverlay &&
        activeDragColumn &&
        createPortal(
          <div
            ref={dragOverlayRef}
            className={styles.dragOverlay}
            style={{
              width: dragOverlay.width,
              height: dragOverlay.height,
              left: 0,
              top: 0,
              transform: `translate3d(${dragOverlay.left}px,${dragOverlay.top}px,0) scale(${shouldReduceMotion() ? 1 : 1.025})`
            }}
            aria-hidden='true'
          >
            <div className={styles.dragOverlaySurface}>
              <div className={styles.dragOverlayGrip}>
                <i />
                <i />
                <i />
              </div>

              <div className={styles.dragOverlayContent}>
              <div className={styles.titleZone}>
                <span
                  className={styles.title}
                  title={activeDragColumn.name}
                >
                  {activeDragColumn.name}
                </span>

              </div>
              </div>

              <div className={styles.dragOverlaySort}>
                {(sortState.find(item => item.id === activeDragColumn.id) != null) && (
                  <span>
                    {sortState.find(item => item.id === activeDragColumn.id)?.direction === 0 ? '↑' : '↓'}
                  </span>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      <span className={styles.srOnly} role='status' aria-live='polite'>{announcement}</span>
      {renderFormatMenu()}
    </div>
  )
}
