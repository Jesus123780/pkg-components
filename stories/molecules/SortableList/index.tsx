'use client'

import React, { useEffect, useState, type ReactNode } from 'react'
import { DragDropContext, Draggable, Droppable, type DropResult } from 'react-beautiful-dnd'
import styles from './styles.module.css'

export interface SortableListProps<T> {
  items: T[]
  getId: (item: T) => string
  /** Row content; `handle` is the keyboard-operable drag handle (space + arrows). */
  renderItem: (item: T, context: { handle: ReactNode, dragging: boolean, index: number }) => ReactNode
  /** Called with the new order of ids; the list shows it until `items` changes. */
  onReorder: (ids: string[]) => void
  disabled?: boolean
  ariaLabel?: string
  /** Accessible label of each handle. */
  handleLabel?: (item: T) => string
}

/** Vertical drag-and-drop list with keyboard support (react-beautiful-dnd). */
export function SortableList<T> ({
  items, getId, renderItem, onReorder, disabled = false, ariaLabel = 'Lista ordenable', handleLabel
}: SortableListProps<T>): React.ReactElement {
  const [ready, setReady] = useState(false)
  useEffect(() => { setReady(true) }, [])

  const handleDragEnd = (result: DropResult): void => {
    if (result.destination == null || result.destination.index === result.source.index) return
    const ids = items.map(getId)
    const [moved] = ids.splice(result.source.index, 1)
    ids.splice(result.destination.index, 0, moved)
    onReorder(ids)
  }

  if (!ready) {
    return (
      <ol className={styles.list} aria-label={ariaLabel}>
        {items.map((item, index) => <li key={getId(item)} className={styles.item}>{renderItem(item, { handle: null, dragging: false, index })}</li>)}
      </ol>
    )
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="sortable-list" direction="vertical" isCombineEnabled={false} ignoreContainerClipping={false} isDropDisabled={disabled}>
        {provided => (
          <ol ref={provided.innerRef} {...provided.droppableProps} className={styles.list} aria-label={ariaLabel}>
            {items.map((item, index) => (
              <Draggable key={getId(item)} draggableId={getId(item)} index={index} isDragDisabled={disabled}>
                {(drag, snapshot) => (
                  <li ref={drag.innerRef} {...drag.draggableProps} className={styles.item} data-dragging={snapshot.isDragging} style={drag.draggableProps.style}>
                    {renderItem(item, {
                      index,
                      dragging: snapshot.isDragging,
                      handle: (
                        <span {...(drag.dragHandleProps ?? {})} className={styles.handle} aria-label={handleLabel?.(item) ?? 'Reordenar'} title="Arrastra, o pulsa espacio y usa las flechas">
                          <span aria-hidden="true">⠿</span>
                        </span>
                      )
                    })}
                  </li>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </ol>
        )}
      </Droppable>
    </DragDropContext>
  )
}
