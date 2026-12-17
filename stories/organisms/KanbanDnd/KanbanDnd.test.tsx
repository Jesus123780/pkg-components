import { render, screen, within } from '@testing-library/react'
import { useLayoutEffect } from 'react'

import { KanbanDnd, type KanbanColumn } from './index'

interface Card { id: string }
const columns: Array<KanbanColumn<Card>> = [
  { id: 'a', title: 'Cocina', items: [{ id: 'c1' }] },
  { id: 'b', title: 'Reparto', items: [] },
  { id: 'paid', title: 'Cobradas', items: [{ id: 'c2' }] }
]

describe('KanbanDnd groups', () => {
  it('renders every column in a single row without groups (previous behavior)', () => {
    render(<KanbanDnd columns={columns} onMove={jest.fn()} renderItem={item => <span>{item.id}</span>} scrollContainerId="scroll" />)
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['Cocina', 'Reparto', 'Cobradas'])
    expect(document.getElementById('scroll')).toHaveAttribute('role', 'region')
  })

  it('splits the columns into labelled regions; the main one holds the scroll id', () => {
    render(
      <KanbanDnd
        columns={columns}
        onMove={jest.fn()}
        renderItem={item => <span>{item.id}</span>}
        scrollContainerId="scroll"
        groups={[
          { id: 'flow', title: 'Flujo operativo', description: 'Etapas del comercio', columnIds: ['a', 'b'] },
          { id: 'money', title: 'Situación financiera', columnIds: ['paid'], placement: 'aside' }
        ]}
      />
    )
    // The group carries the title; its inner scroll has a generic name so it is not announced twice.
    expect(screen.getByRole('group', { name: 'Flujo operativo' })).toHaveAttribute('data-placement', 'main')
    const flow = screen.getByRole('region', { name: 'Desplazar columnas' })
    expect(flow).toHaveAttribute('id', 'scroll')
    expect(flow.closest('[data-layout]')).toHaveAttribute('data-layout', 'split')
    expect(within(flow).getByText('Cocina')).toBeInTheDocument()
    expect(within(flow).queryByText('Cobradas')).toBeNull()
    expect(screen.getByText('Etapas del comercio')).toBeInTheDocument()
    const money = screen.getByRole('group', { name: 'Situación financiera' })
    expect(money).toHaveAttribute('data-placement', 'aside')
    expect(within(money).getByText('c2')).toBeInTheDocument()
  })

  it('shows the empty state of a group without columns', () => {
    render(
      <KanbanDnd
        columns={columns}
        onMove={jest.fn()}
        renderItem={item => <span>{item.id}</span>}
        groups={[{ id: 'flow', title: 'Flujo operativo', columnIds: [], emptyState: <p>Crea tu primera etapa</p> }]}
      />
    )
    expect(screen.getByText('Crea tu primera etapa')).toBeInTheDocument()
    expect(screen.queryByText('Cocina')).toBeNull()
    expect(screen.getByRole('group', { name: 'Flujo operativo' }).closest('[data-layout]')).toHaveAttribute('data-layout', 'single')
  })

  it('keeps the grouped scroll node stable once drag and drop is ready (consumers resolve it by id)', () => {
    const seen: Array<HTMLElement | null> = []
    const Probe = (): null => {
      // Layout effects of the first commit run before KanbanDnd turns `ready` on.
      useLayoutEffect(() => { seen.push(document.getElementById('scroll')) }, [])
      return null
    }
    render(
      <KanbanDnd
        columns={columns}
        onMove={jest.fn()}
        renderItem={() => <Probe />}
        scrollContainerId="scroll"
        groups={[{ id: 'flow', title: 'Flujo operativo', columnIds: ['a'] }]}
      />
    )
    expect(document.querySelector('[data-rbd-droppable-id="a"]')).toBeInTheDocument()
    expect(seen[0]).not.toBeNull()
    expect(seen[0]).toBe(document.getElementById('scroll'))
    expect(seen[0]?.isConnected).toBe(true)
  })

  it('hosts column reordering inside the first main group, never in the aside', () => {
    render(
      <KanbanDnd
        columns={columns}
        onMove={jest.fn()}
        onColumnMove={jest.fn()}
        renderItem={item => <span>{item.id}</span>}
        groups={[
          { id: 'flow', title: 'Flujo operativo', columnIds: ['a', 'b'] },
          { id: 'money', title: 'Situación financiera', columnIds: ['paid'], placement: 'aside' }
        ]}
      />
    )
    const droppables = document.querySelectorAll<HTMLElement>('[data-rbd-droppable-id="__kanban_columns__"]')
    expect(droppables).toHaveLength(1)
    const flow = screen.getByRole('group', { name: 'Flujo operativo' })
    const money = screen.getByRole('group', { name: 'Situación financiera' })
    expect(flow).toContainElement(droppables[0])
    expect(money.querySelector('[data-rbd-droppable-id="__kanban_columns__"]')).toBeNull()
  })
})
