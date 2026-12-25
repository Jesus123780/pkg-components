'use client'

import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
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
import { CollapsedGroup, PanelIcon } from './CollapsedGroup'
import { ScrollHints } from './ScrollHints'
import styles from './styles.module.css'

/** Generic UI contracts. Persistence and product-specific logic remain outside pkg-components. */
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
  /** Small icon of the column (shown in a pastel tile of its color). Defaults to the title's initial. */
  icon?: ReactNode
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
  /**
   * Columns whose cards can be reordered inside the column (a same-column drop calls `onMove` with
   * equal source and target ids). Absent: a same-column drop is ignored.
   */
  canReorder?: (column: KanbanColumn<T>) => boolean
  /** Enables reordering columns by their header handle. */
  onColumnMove?: (move: KanbanColumnMove) => void
  isColumnDragDisabled?: (column: KanbanColumn<T>) => boolean
  ariaLabel?: string
  className?: string
  /** id of the horizontal scroll container (e.g. for HorizontalScrollWrapper's minimap). */
  scrollContainerId?: string
  /**
   * Optional regions of the board. Each column belongs to at most one group (columns left out
   * are not rendered). `main` groups lay columns side by side and scroll horizontally (the first
   * one holds `scrollContainerId` and column reordering: `onColumnMove` indexes count within it);
   * `aside` groups are a fixed panel with stacked lanes. Cards still move between groups.
   */
  groups?: KanbanGroup[]
}

export interface KanbanGroup {
  id: string
  title: ReactNode
  description?: ReactNode
  /** Small marks next to the title (e.g. "Personalizable", "Automática"). */
  badge?: ReactNode
  headerActions?: ReactNode
  columnIds: readonly string[]
  placement?: 'main' | 'aside'
  /** Rendered when the group has no columns. */
  emptyState?: ReactNode
  /**
   * Only for `aside` groups next to a `main` one: lets the user fold the panel into a rail that keeps
   * every column's name and total. While a card that fits in it is dragged, the panel opens by itself.
   */
  collapsible?: { collapsed: boolean, onChange: (collapsed: boolean) => void }
}

type ActiveDrag = { itemId: string, sourceColumnId: string } | null

const COLUMNS_DROPPABLE = '__kanban_columns__'

/** "EN CAMINO" → "En camino"; titles already in mixed case are kept as written. */
const sentenceCase = (title: string): string =>
  title === title.toUpperCase() ? title.charAt(0) + title.slice(1).toLocaleLowerCase('es') : title
const initialOf = (title: string): string => title.trim().charAt(0).toLocaleUpperCase('es')

const GripIcon = (): ReactElement => (
  <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true" focusable="false">
    {[3, 8, 13].flatMap(y => [2.5, 7.5].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" fill="currentColor" />))}
  </svg>
)

/** Empty lane: a light inbox glyph and one line, centered; no box competing with real cards. */
const EmptyState = ({ label, over }: { label: string, over: boolean }): ReactElement => (
  <div className={styles.empty} data-over={over}>
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 13.5 5.6 6.3A2 2 0 0 1 7.5 5h9a2 2 0 0 1 1.9 1.3L21 13.5" />
      <path d="M3 13.5V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4.5h-5.2a1 1 0 0 0-.9.6l-.6 1.3a1 1 0 0 1-.9.6h-2.8a1 1 0 0 1-.9-.6l-.6-1.3a1 1 0 0 0-.9-.6Z" />
    </svg>
    <p>{label}</p>
  </div>
)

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
  canReorder,
  disabled = false,
  isItemDragDisabled,
  canDrop,
  handlePlacement = 'bar',
  onColumnMove,
  isColumnDragDisabled,
  ariaLabel = 'Tablero Kanban',
  className = '',
  scrollContainerId,
  groups
}: KanbanDndProps<T>) {
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState<ActiveDrag>(null)
  const activeItemRef = useRef<T | null>(null)
  const descriptionPrefix = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const panelToggleRef = useRef<HTMLButtonElement>(null)
  /** User-made fold/unfold waiting for its render: focus follows the toggle, the view goes to the lane. */
  const panelChange = useRef<{ laneId?: string } | null>(null)

  useEffect(() => {
    setReady(true)
  }, [])

  useEffect(() => {
    const change = panelChange.current
    if (change === null) return
    panelChange.current = null
    panelToggleRef.current?.focus({ preventScroll: true })
    if (change.laneId === undefined) {
      panelToggleRef.current?.scrollIntoView?.({ block: 'nearest' })
      return
    }
    const lane = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[data-column-id]') ?? [])
      .find(node => node.dataset.columnId === change.laneId)
    lane?.scrollIntoView?.({ block: 'nearest' })
  }, [groups])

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
    // Capture this card now: `accepts` runs in the flushSync render below, before onDragStart.
    activeItemRef.current = findItem(before.draggableId) ?? null
    flushSync(() => setActive({ itemId: before.draggableId, sourceColumnId }))
  }, [columnOf, findItem])

  const handleDragStart = useCallback((start: DragStart) => {
    if (start.type !== 'kanban-card') return
    // Hold the original card so optimistic updates, pagination and sorting
    // cannot unmount the clone while its drop animation is in progress.
    activeItemRef.current = findItem(start.draggableId) ?? null
  }, [findItem])

  const accepts = useCallback((columnId: string): boolean => {
    if (!active || !canDrop) return true
    if (columnId === active.sourceColumnId) return true
    // Never trust a card held from an earlier drag: it carries its old column.
    const held = activeItemRef.current
    const item = held?.id === active.itemId ? held : findItem(active.itemId)

    return item ? canDrop(item, active.sourceColumnId, columnId) : true
  }, [active, canDrop, findItem])

  const handleDragEnd = useCallback((result: DropResult) => {
    setActive(null)
    const held = activeItemRef.current
    activeItemRef.current = null
    const { source, destination, draggableId, type } = result
    if (!destination || disabled) return

    if (type === 'kanban-column') {
      if (source.index !== destination.index) {
        onColumnMove?.({ columnId: draggableId, sourceIndex: source.index, targetIndex: destination.index })
      }
      return
    }
    const sameColumn = source.droppableId === destination.droppableId
    const sourceColumn = columns.find(column => column.id === source.droppableId)
    const targetColumn = columns.find(column => column.id === destination.droppableId)
    if (!sourceColumn || !targetColumn || targetColumn.dropDisabled) return
    if (sameColumn && (source.index === destination.index || !canReorder?.(sourceColumn))) return

    const item = sourceColumn.items[source.index] ?? held
    if (!item || item.id !== draggableId || isItemDragDisabled?.(item)) return
    if (!sameColumn && canDrop && !canDrop(item, sourceColumn.id, targetColumn.id)) return

    onMove({
      itemId: draggableId,
      sourceColumnId: source.droppableId,
      targetColumnId: destination.droppableId,
      sourceIndex: source.index,
      targetIndex: destination.index
    })
  }, [canDrop, canReorder, columns, disabled, isItemDragDisabled, onColumnMove, onMove])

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
                <GripIcon />
              </span>
              )
            : null}
          {/* The only colored element of the column: its identity, not a decoration of the whole lane. */}
          <span className={styles.stageIcon} aria-hidden="true">{column.icon ?? initialOf(column.title)}</span>
          <div className={styles.heading}>
            <div className={styles.titleRow}>
              <Text as='h2' title={column.title}>{sentenceCase(column.title)}</Text>
              <span className={styles.count} aria-label={`${count} elementos`}>{count}</span>
            </div>
            {column.badge != null && <div className={styles.badge}>{column.badge}</div>}
          </div>
          {column.headerActions}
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
                  <EmptyState label={column.emptyLabel || 'Sin elementos'} over={snapshot.isDraggingOver} />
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
              : <EmptyState label={column.emptyLabel || 'Sin elementos'} over={false} />}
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
      'data-column-id': column.id,
      'data-variant': column.variant ?? 'default',
      'data-drop': dropState,
      'aria-label': `${column.title}, ${count} elementos`,
      style: {
        '--kanban-color': column.color ?? 'var(--color-text-black)',
        '--kanban-background': column.backgroundColor ?? 'var(--color-neutral-gray)'
      } as CSSProperties
    }
  }

  /** One row of columns; the reorderable row hosts the column droppable (only one per board). */
  const renderRow = (rowColumns: Array<KanbanColumn<T>>, reorderable: boolean, rowClassName: string): ReactNode => onColumnMove != null && ready && reorderable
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
          <div ref={provided.innerRef} {...provided.droppableProps} className={rowClassName}>
            {rowColumns.map((column, index) => (
              <Draggable
                key={column.id}
                draggableId={column.id}
                index={index}
                isDragDisabled={Boolean(disabled || isColumnDragDisabled?.(column))}
              >
                {(providedColumn, snapshotColumn) => {
                  const canDrag = !(disabled || isColumnDragDisabled?.(column) === true)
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
      <div className={rowClassName}>
        {rowColumns.map(column => (
          <section key={column.id} {...sectionProps(column)}>
            {renderColumn(column)}
          </section>
        ))}
      </div>
      )

  const byColumnId = new Map(columns.map(column => [column.id, column]))
  const firstMain = groups?.find(group => (group.placement ?? 'main') === 'main')?.id
  // Two tracks only when both regions exist; otherwise one track (no empty column, no stretched aside).
  const asideGroup = firstMain != null ? groups?.find(group => group.placement === 'aside') : undefined
  /** Folded only beside a main group, and never while the dragged card could be dropped in it. */
  const isCollapsed = (group: KanbanGroup, groupColumns: Array<KanbanColumn<T>>): boolean =>
    firstMain != null && group.placement === 'aside' && group.collapsible?.collapsed === true && groupColumns.length > 0 &&
    !(active !== null && groupColumns.some(column => column.dropDisabled !== true && accepts(column.id)))
  const columnsOf = (group: KanbanGroup): Array<KanbanColumn<T>> =>
    group.columnIds.map(id => byColumnId.get(id)).filter((column): column is KanbanColumn<T> => column != null)
  const groupsLayout = asideGroup === undefined ? 'single' : isCollapsed(asideGroup, columnsOf(asideGroup)) ? 'rail' : 'split'
  const board = groups != null
    ? (
      <div className={styles.groups} data-layout={groupsLayout}>
        {groups.map(group => {
          const placement = group.placement ?? 'main'
          const groupColumns = columnsOf(group)
          const titleId = `${descriptionPrefix}-group-${group.id}`
          const isFirstMain = group.id === firstMain
          const collapsible = placement === 'aside' && firstMain != null ? group.collapsible : undefined
          const changePanel = (collapsed: boolean, laneId?: string): void => {
            panelChange.current = { laneId }
            collapsible?.onChange(collapsed)
          }
          const folded = isCollapsed(group, groupColumns)
          // Opened only by the drag: where the rail sits above the board it keeps its place, so nothing shifts.
          const openedByDrag = collapsible?.collapsed === true && !folded && active !== null
          const rail = folded || openedByDrag
            ? (
              <CollapsedGroup
                key={`${group.id}-rail`}
                titleId={titleId}
                title={group.title}
                toggleRef={openedByDrag ? null : panelToggleRef}
                onExpand={laneId => { changePanel(false, laneId) }}
                placeholder={openedByDrag}
                lanes={groupColumns.map(column => ({
                  id: column.id,
                  title: sentenceCase(column.title),
                  count: column.totalCount ?? column.items.length,
                  icon: column.icon ?? initialOf(column.title),
                  style: sectionProps(column).style
                }))}
              />
              )
            : null
          if (folded) return rail
          const panel = (
            <div key={group.id} className={styles.group} data-placement={placement} role="group" aria-labelledby={titleId}>
              <header className={styles.groupHeader}>
                <div className={styles.groupHeading}>
                  <div className={styles.groupTitleRow}>
                    <h2 id={titleId} className={styles.groupTitle}>{group.title}</h2>
                    {group.badge}
                  </div>
                  {group.description != null && <p className={styles.groupDescription}>{group.description}</p>}
                </div>
                {group.headerActions}
                {collapsible != null && groupColumns.length > 0 && (
                  <button
                    ref={panelToggleRef}
                    type="button"
                    className={styles.panelToggle}
                    aria-expanded
                    aria-label="Ocultar panel"
                    aria-describedby={titleId}
                    title="Ocultar panel"
                    onClick={() => { changePanel(true) }}
                  >
                    <PanelIcon direction="close" />
                  </button>
                )}
              </header>
              {groupColumns.length === 0
                ? <div className={styles.groupEmpty}>{group.emptyState}</div>
                : placement === 'main'
                  ? (
                    <ScrollHints
                      id={isFirstMain ? scrollContainerId : undefined}
                      // Generic name: the enclosing group already carries the title (avoids announcing it twice).
                      ariaLabel="Desplazar columnas"
                      counts={groupColumns.map(column => column.totalCount ?? column.items.length)}
                      // `ready` swaps the plain row for the droppable one.
                      layoutKey={`${String(ready)}:${groupColumns.map(column => column.id).join('|')}`}
                    >
                      {renderRow(groupColumns, isFirstMain, styles.columns)}
                    </ScrollHints>
                    )
                  : renderRow(groupColumns, false, styles.stack)}
            </div>
          )
          return rail === null ? panel : [rail, panel]
        })}
      </div>
      )
    : renderRow(columns, true, styles.columns)

  return (
    <div
      ref={rootRef}
      id={groups != null ? undefined : scrollContainerId}
      className={`${styles.board} ${className}`.trim()}
      data-grouped={groups != null}
      role="region"
      aria-label={ariaLabel}
      // Focusable so keyboard users can scroll the board horizontally (grouped: each main group scrolls).
      tabIndex={groups != null ? undefined : 0}
      data-dragging={active != null}
    >
      {/* Always mounted (droppables stay gated by `ready`): swapping it in on mount would remount
          the board, and a grouped board's scroll node (`scrollContainerId`) would be replaced under
          consumers that already resolved it (e.g. HorizontalScrollWrapper's minimap). */}
      <DragDropContext
        onBeforeCapture={handleBeforeCapture}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {board}
      </DragDropContext>
    </div>
  )
}
