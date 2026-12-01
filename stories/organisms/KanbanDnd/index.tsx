'use client'

import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode
} from 'react'
import { flushSync } from 'react-dom'
import {
  DragDropContext,
  Draggable,
  Droppable,
  type BeforeCapture,
  type DraggableProvided,
  type DraggableProvidedDragHandleProps,
  type DraggableStateSnapshot,
  type DropResult,
  type DragStart
} from 'react-beautiful-dnd'
import { Text } from '../../atoms'
import styles from './styles.module.css'

/** Generic UI contracts. Persistence and Venty-specific logic remain outside pkg-components. */
export interface KanbanItem {
  id: string
}

export interface KanbanColumn<T extends KanbanItem> {
  id: string
  title: string
  /** Long help text: shown on demand (tooltip / screen readers), never truncated in the header. */
  description?: string | null
  color?: string
  backgroundColor?: string
  items: T[]
  totalCount?: number
  dropDisabled?: boolean
  emptyLabel?: string
  footer?: ReactNode
  /** Small content under the title (e.g. a category chip or a lock). */
  badge?: ReactNode
  /** Visual emphasis of the whole column; 'highlight' frames columns with special consequences. */
  variant?: 'default' | 'highlight'
  /** Extra controls in the header (e.g. a column menu). */
  headerActions?: ReactNode
}

export interface KanbanMove {
  itemId: string
  sourceColumnId: string
  targetColumnId: string
  sourceIndex: number
  targetIndex: number
}

export interface KanbanColumnMove {
  columnId: string
  sourceIndex: number
  targetIndex: number
}

export interface KanbanRenderItemContext {
  dragging: boolean
  isDropAnimating: boolean
  /**
   * Ready-made drag handle (only with `handlePlacement="item"`): place it inside the
   * card. It is keyboard operable (space + arrows) and announced to screen readers.
   */
  dragHandle?: ReactNode
}

export interface KanbanDndProps<T extends KanbanItem> {
  columns: Array<KanbanColumn<T>>
  renderItem: (item: T, context: KanbanRenderItemContext) => ReactNode
  onMove: (move: KanbanMove) => void
  disabled?: boolean
  isItemDragDisabled?: (item: T) => boolean
  /**
   * Per-drag rule, evaluated when a drag starts: columns that return false are
   * dimmed and do not accept the drop, so invalid moves are visible before dropping.
   */
  canDrop?: (item: T, sourceColumnId: string, targetColumnId: string) => boolean
  /** 'bar' (default): handle in a bar above each card. 'item': the card renders `context.dragHandle`. */
  handlePlacement?: 'bar' | 'item'
  /** Enables reordering columns by their header handle. */
  onColumnMove?: (move: KanbanColumnMove) => void
  isColumnDragDisabled?: (column: KanbanColumn<T>) => boolean
  ariaLabel?: string
  className?: string
  /** id of the horizontal scroll container (e.g. for HorizontalScrollWrapper's minimap). */
  scrollContainerId?: string
}

type ActiveDrag = { itemId: string, sourceColumnId: string } | null

const COLUMNS_DROPPABLE = '__kanban_columns__'

/**
 * RBD 13.1.1 uses position:fixed during dragging.
 * CSS transforms on any ancestor create an incorrect positioning context.
 * Droppable.renderClone re-parents the active item into document.body, so
 * app-shell transitions, sidebars, scroll wrappers and CSS animations cannot
 * displace the dragging card.
 */
export function KanbanDnd<T extends KanbanItem> ({
  columns,
  renderItem,
  onMove,
  disabled = false,
  isItemDragDisabled,
  canDrop,
  handlePlacement = 'bar',
  onColumnMove,
  isColumnDragDisabled,
  ariaLabel = 'Tablero Kanban',
  className = '',
  scrollContainerId
}: KanbanDndProps<T>) {
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState<ActiveDrag>(null)
  const activeItemRef = useRef<T | null>(null)
  const descriptionPrefix = useId()

  useEffect(() => {
    setReady(true)
  }, [])

  const findItem = useCallback((id: string): T | undefined => {
    for (const column of columns) {
      const result = column.items.find(item => item.id === id)
      if (result) return result
    }
    return undefined
  }, [columns])

  const columnOf = useCallback((itemId: string): string | null =>
    columns.find(column => column.items.some(item => item.id === itemId))?.id ?? null, [columns])

  // Before RBD measures droppables: decide which columns accept this card, so
  // `isDropDisabled` is already correct for the whole drag (flushSync commits it now).
  const handleBeforeCapture = useCallback((before: BeforeCapture) => {
    const sourceColumnId = columnOf(before.draggableId)
    if (!sourceColumnId) return
    flushSync(() => setActive({ itemId: before.draggableId, sourceColumnId }))
  }, [columnOf])

  const handleDragStart = useCallback((start: DragStart) => {
    if (start.type !== 'kanban-card') return
    // Hold the original card so optimistic updates, pagination and sorting
    // cannot unmount the clone while its drop animation is in progress.
    activeItemRef.current = findItem(start.draggableId) ?? null
  }, [findItem])

  const accepts = useCallback((columnId: string): boolean => {
    if (!active || !canDrop) return true
    if (columnId === active.sourceColumnId) return true
    const item = activeItemRef.current ?? findItem(active.itemId)

    return item ? canDrop(item, active.sourceColumnId, columnId) : true
  }, [active, canDrop, findItem])

  const handleDragEnd = useCallback((result: DropResult) => {
    setActive(null)
    const { source, destination, draggableId, type } = result
    if (!destination || disabled) return

    if (type === 'kanban-column') {
      if (source.index !== destination.index) {
        onColumnMove?.({ columnId: draggableId, sourceIndex: source.index, targetIndex: destination.index })
      }
      return
    }
    if (source.droppableId === destination.droppableId) return

    const sourceColumn = columns.find(column => column.id === source.droppableId)
    const targetColumn = columns.find(column => column.id === destination.droppableId)
    if (!sourceColumn || !targetColumn || targetColumn.dropDisabled) return

    const item = sourceColumn.items[source.index] ?? activeItemRef.current
    if (!item || item.id !== draggableId || isItemDragDisabled?.(item)) return
    if (canDrop && !canDrop(item, sourceColumn.id, targetColumn.id)) return

    onMove({
      itemId: draggableId,
      sourceColumnId: source.droppableId,
      targetColumnId: destination.droppableId,
      sourceIndex: source.index,
      targetIndex: destination.index
    })
  }, [canDrop, columns, disabled, isItemDragDisabled, onColumnMove, onMove])

  const renderHandle = (item: T | undefined, provided: DraggableProvided) => (
    <div
      {...(provided.dragHandleProps ?? {})}
      className={handlePlacement === 'item' ? `${styles.handle} ${styles.handleInline}` : styles.handle}
      data-swipe-ignore="true"
      aria-label={item ? `Mover tarjeta ${item.id}` : 'Mover tarjeta'}
      title="Arrastra, o pulsa espacio y usa las flechas"
    >
      <span aria-hidden="true">⠿</span>
    </div>
  )

  const renderDraggableCard = (
    item: T | undefined,
    provided: DraggableProvided,
    snapshot: DraggableStateSnapshot,
    isClone: boolean
  ) => (
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      className={styles.item}
      data-dragging={snapshot.isDragging}
      data-clone={isClone}
      // IMPORTANT: RBD owns position/top/left/transform/transition.
      // Never replace or merge these with drag offsets or custom transforms.
      style={provided.draggableProps.style}
    >
      {handlePlacement === 'bar' && (
        <div className={styles.itemHeader}>
          <Text className={styles.itemLabel} customSize='0.625rem' weight={600} customColor='var(--color-text-gray-light, #666)'>Mover tarjeta</Text>
          {renderHandle(item, provided)}
        </div>
      )}
      {item != null && renderItem(item, {
        dragging: snapshot.isDragging,
        isDropAnimating: snapshot.isDropAnimating,
        dragHandle: handlePlacement === 'item' ? renderHandle(item, provided) : undefined
      })}
    </div>
  )

  const renderColumn = (
    column: KanbanColumn<T>,
    columnHandle?: DraggableProvidedDragHandleProps | null
  ) => {
    const count = column.totalCount ?? column.items.length
    const allowed = accepts(column.id)
    const dropState = !active ? undefined : column.id === active.sourceColumnId ? 'source' : allowed && !column.dropDisabled ? 'allowed' : 'blocked'
    const descriptionId = column.description ? `${descriptionPrefix}-${column.id}` : undefined

    return (
      <>
        <header className={styles.header}>
          {columnHandle
            ? (
              <span
                {...columnHandle}
                className={styles.columnHandle}
                aria-label={`Reordenar columna ${column.title}`}
                title="Arrastra para reordenar la columna"
              >
                <span aria-hidden="true">⋮⋮</span>
              </span>
              )
            : <span className={styles.indicator} aria-hidden="true" />}
          <div className={styles.heading}>
            <Text as='h2' title={column.title}>{column.title}</Text>
            {column.badge != null && <div className={styles.badge}>{column.badge}</div>}
          </div>
          {column.description && (
            <span
              className={styles.info}
              tabIndex={0}
              role="note"
              aria-label={`Ayuda de ${column.title}`}
              aria-describedby={descriptionId}
            >
              <span aria-hidden="true">i</span>
              {/* Shown on hover/focus; also read by screen readers through aria-describedby. */}
              <span id={descriptionId} className={styles.infoPopover}>{column.description}</span>
            </span>
          )}
          <Text className={styles.count} aria-label={`${count} elementos`} customSize='var(--font-size-sm, 0.75rem)' weight={700}>{count}</Text>
          {column.headerActions}
        </header>

        {ready ? (
          <Droppable
            droppableId={column.id}
            direction="vertical"
            type="kanban-card"
            isDropDisabled={Boolean(disabled || column.dropDisabled || !allowed)}
            // React 19 ignores RBD's defaultProps on function components: pass them explicitly.
            isCombineEnabled={false}
            ignoreContainerClipping={false}
            // RBD's Cloning API re-parents the drag preview OUT of .content.
            getContainerForClone={() => document.body}
            renderClone={(provided, snapshot, rubric) => {
              const cached = activeItemRef.current
              const item = cached?.id === rubric.draggableId
                ? cached
                : findItem(rubric.draggableId)

              return renderDraggableCard(item, provided, snapshot, true)
            }}
          >
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={styles.list}
                data-over={snapshot.isDraggingOver}
                data-drop={dropState}
              >
                {column.items.length === 0 && (
                  <Text as='p' className={styles.empty} data-over={snapshot.isDraggingOver} customSize='var(--font-size-sm, 0.75rem)' customColor='var(--color-text-gray-light, #666)' align='center'>
                    {column.emptyLabel || 'Sin elementos'}
                  </Text>
                )}
                {column.items.map((item, index) => (
                  <Draggable
                    key={item.id}
                    draggableId={item.id}
                    index={index}
                    isDragDisabled={Boolean(disabled || isItemDragDisabled?.(item))}
                  >
                    {(providedCard, snapshotCard) =>
                      renderDraggableCard(item, providedCard, snapshotCard, false)}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        ) : (
          <div className={styles.list} aria-busy="true">
            {(column.items.length > 0)
              ? column.items.map(item => (
                <div className={styles.item} key={item.id}>
                  {renderItem(item, { dragging: false, isDropAnimating: false })}
                </div>
              ))
              : <Text as='p' className={styles.empty} customSize='var(--font-size-sm, 0.75rem)' customColor='var(--color-text-gray-light, #666)' align='center'>{column.emptyLabel || 'Sin elementos'}</Text>}
          </div>
        )}
        {column.footer != null && <footer className={styles.footer}>{column.footer}</footer>}
      </>
    )
  }

  const sectionProps = (column: KanbanColumn<T>) => {
    const count = column.totalCount ?? column.items.length
    const dropState = !active ? undefined : column.id === active.sourceColumnId ? 'source' : accepts(column.id) && !column.dropDisabled ? 'allowed' : 'blocked'

    return {
      className: styles.column,
      'data-variant': column.variant ?? 'default',
      'data-drop': dropState,
      'aria-label': `${column.title}, ${count} elementos`,
      style: {
        '--kanban-color': column.color ?? 'var(--color-text-black)',
        '--kanban-background': column.backgroundColor ?? 'var(--color-neutral-gray)'
      } as CSSProperties
    }
  }

  const board = onColumnMove && ready
    ? (
      <Droppable
        droppableId={COLUMNS_DROPPABLE}
        direction="horizontal"
        type="kanban-column"
        isDropDisabled={false}
        isCombineEnabled={false}
        ignoreContainerClipping={false}
      >
        {provided => (
          <div ref={provided.innerRef} {...provided.droppableProps} className={styles.columns}>
            {columns.map((column, index) => (
              <Draggable
                key={column.id}
                draggableId={column.id}
                index={index}
                isDragDisabled={Boolean(disabled || isColumnDragDisabled?.(column))}
              >
                {(providedColumn, snapshotColumn) => {
                  const canDrag = !(disabled || isColumnDragDisabled?.(column))
                  return (
                    <section
                      ref={providedColumn.innerRef}
                      {...providedColumn.draggableProps}
                      {...sectionProps(column)}
                      data-column-dragging={snapshotColumn.isDragging}
                      style={{ ...sectionProps(column).style, ...providedColumn.draggableProps.style }}
                    >
                      {renderColumn(column, canDrag ? providedColumn.dragHandleProps : null)}
                    </section>
                  )
                }}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
      )
    : (
      <div className={styles.columns}>
        {columns.map(column => (
          <section key={column.id} {...sectionProps(column)}>
            {renderColumn(column)}
          </section>
        ))}
      </div>
      )

  return (
    <div
      id={scrollContainerId}
      className={`${styles.board} ${className}`.trim()}
      role="region"
      aria-label={ariaLabel}
      // Focusable so keyboard users can scroll the board horizontally.
      tabIndex={0}
      data-dragging={active != null}
    >
      {ready
        ? (
          <DragDropContext
            onBeforeCapture={handleBeforeCapture}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            {board}
          </DragDropContext>
          )
        : board}
    </div>
  )
}
