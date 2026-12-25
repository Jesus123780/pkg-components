import { act, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'

import { KanbanDnd, type KanbanColumn } from './index'

interface ContextProps {
  onBeforeCapture: (before: { draggableId: string, mode: string }) => void
  onDragStart: (start: { draggableId: string, type: string }) => void
  onDragEnd: (result: unknown) => void
}
const mockDnd: { context: ContextProps | null, disabled: Map<string, boolean> } = { context: null, disabled: new Map() }

// Lightweight RBD: records each droppable's isDropDisabled and exposes the context handlers.
jest.mock('react-beautiful-dnd', () => {
  const provided = { innerRef: () => undefined, droppableProps: {}, draggableProps: {}, dragHandleProps: {}, placeholder: null }
  return {
    DragDropContext: (props: ContextProps & { children: ReactNode }) => { mockDnd.context = props; return props.children },
    Droppable: (props: { droppableId: string, isDropDisabled?: boolean, children: (p: unknown, s: unknown) => ReactNode }) => {
      mockDnd.disabled.set(props.droppableId, props.isDropDisabled === true)
      return props.children(provided, { isDraggingOver: false })
    },
    Draggable: (props: { children: (p: unknown, s: unknown) => ReactNode }) => props.children(provided, { isDragging: false })
  }
})

interface Card { id: string, columnId: string }
const board = (cardColumn: string): Array<KanbanColumn<Card>> => ['a', 'b', 'c'].map(id => ({
  id, title: id.toUpperCase(), items: id === cardColumn ? [{ id: 'card', columnId: cardColumn }] : []
}))
// Same rule as the orders board: the card must still be in the source column, then a → b → c.
const NEXT: Record<string, string> = { a: 'b', b: 'c' }
const canDrop = (item: Card, source: string, target: string): boolean => item.columnId === source && NEXT[source] === target

const drag = (to: string | null, from: string): string[] => {
  act(() => { mockDnd.context?.onBeforeCapture({ draggableId: 'card', mode: 'FLUID' }) })
  act(() => { mockDnd.context?.onDragStart({ draggableId: 'card', type: 'kanban-card' }) })
  const enabled = ['a', 'b', 'c'].filter(id => mockDnd.disabled.get(id) === false && id !== from)
  act(() => {
    mockDnd.context?.onDragEnd({
      draggableId: 'card', type: 'kanban-card', source: { droppableId: from, index: 0 }, destination: to !== null ? { droppableId: to, index: 0 } : null
    })
  })
  return enabled
}

describe('KanbanDnd · destinos habilitados entre arrastres', () => {
  it('el segundo arrastre de la misma tarjeta usa su columna nueva, no la del arrastre anterior', () => {
    const onMove = jest.fn()
    const { rerender } = render(<KanbanDnd columns={board('a')} onMove={onMove} canDrop={canDrop} renderItem={c => <span>{c.id}</span>} />)
    expect(drag('b', 'a')).toEqual(['b'])
    expect(onMove).toHaveBeenCalledTimes(1)

    // The board confirms the move: the card is now in B.
    rerender(<KanbanDnd columns={board('b')} onMove={onMove} canDrop={canDrop} renderItem={c => <span>{c.id}</span>} />)
    expect(drag('c', 'b')).toEqual(['c'])
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ sourceColumnId: 'b', targetColumnId: 'c' }))
  })
})

describe('KanbanDnd · reordenar dentro de la columna', () => {
  const two: Array<KanbanColumn<Card>> = [{ id: 'a', title: 'A', items: [{ id: 'card', columnId: 'a' }, { id: 'other', columnId: 'a' }] }]
  const reorder = (index: number) => act(() => {
    mockDnd.context?.onDragEnd({ draggableId: 'card', type: 'kanban-card', source: { droppableId: 'a', index: 0 }, destination: { droppableId: 'a', index } })
  })

  it('con canReorder emite el movimiento en la misma columna con el índice nuevo', () => {
    const onMove = jest.fn()
    render(<KanbanDnd columns={two} onMove={onMove} canReorder={() => true} renderItem={c => <span>{c.id}</span>} />)
    reorder(1)
    expect(onMove).toHaveBeenCalledWith({ itemId: 'card', sourceColumnId: 'a', targetColumnId: 'a', sourceIndex: 0, targetIndex: 1 })
  })

  it('sin canReorder, o soltando en el mismo lugar, no emite nada', () => {
    const onMove = jest.fn()
    const { rerender } = render(<KanbanDnd columns={two} onMove={onMove} renderItem={c => <span>{c.id}</span>} />)
    reorder(1)
    rerender(<KanbanDnd columns={two} onMove={onMove} canReorder={() => true} renderItem={c => <span>{c.id}</span>} />)
    reorder(0)
    expect(onMove).not.toHaveBeenCalled()
  })
})

describe('KanbanDnd · panel lateral plegado', () => {
  const setup = (rule: typeof canDrop): jest.Mock => {
    const onChange = jest.fn()
    render(
      <KanbanDnd
        columns={board('a')}
        onMove={jest.fn()}
        canDrop={rule}
        renderItem={c => <span>{c.id}</span>}
        groups={[
          { id: 'main', title: 'Etapas', columnIds: ['a', 'b'] },
          { id: 'side', title: 'Panel', columnIds: ['c'], placement: 'aside', collapsible: { collapsed: true, onChange } }
        ]}
      />
    )
    return onChange
  }
  const capture = (): void => { act(() => { mockDnd.context?.onBeforeCapture({ draggableId: 'card', mode: 'FLUID' }) }) }

  it('se abre mientras se arrastra una tarjeta que cabe en él y se pliega al soltar', () => {
    const onChange = setup((_, source, target) => source === 'a' && target === 'c')
    expect(screen.queryByRole('region', { name: 'C, 0 elementos' })).toBeNull()
    capture()
    expect(screen.getByRole('region', { name: 'C, 0 elementos' })).toHaveAttribute('data-drop', 'allowed')
    act(() => { mockDnd.context?.onDragEnd({ draggableId: 'card', type: 'kanban-card', source: { droppableId: 'a', index: 0 }, destination: null }) })
    expect(screen.queryByRole('region', { name: 'C, 0 elementos' })).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('sigue plegado si ninguna de sus columnas acepta la tarjeta', () => {
    setup((_, source, target) => source === 'a' && target === 'b')
    capture()
    expect(screen.queryByRole('region', { name: 'C, 0 elementos' })).toBeNull()
  })
})
