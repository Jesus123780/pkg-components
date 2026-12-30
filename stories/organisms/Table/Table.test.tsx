import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Table, TableCell, type TableSortChange } from './index'
import { calculateWidths, collisionIndex, headerFitWidths, moveItem, reconcileOrder, resizePair } from './tableLayout'

jest.mock('../../atoms', () => ({ Icon: () => null }))
jest.mock('../../../helpers', () => ({ getGlobalStyle: () => '' }))

// jsdom lacks PointerEvent: minimal polyfill carrying the fields the Table reads.
// Factory (not a class): ts-jest compiles to ES5, which cannot extend native events.
function TestPointerEvent (type: string, init: PointerEventInit = {}): MouseEvent {
  const event = new MouseEvent(type, init)
  Object.defineProperties(event, {
    pointerId: { value: init.pointerId ?? 1 },
    isPrimary: { value: init.isPrimary ?? true },
    pointerType: { value: init.pointerType ?? 'mouse' }
  })
  return event
}
if (typeof window.PointerEvent === 'undefined') (window as any).PointerEvent = TestPointerEvent
const pointer = (type: string, clientX: number): Event => new window.PointerEvent(type, { pointerId: 1, clientX, clientY: 10, bubbles: true })

const titles = [
  { name: 'Nombre', key: 'name', width: '1fr' },
  { name: 'Rol', key: 'role', width: '2fr' },
  { name: 'Estado', key: 'status', width: '120px' }
]
const data = [{ name: 'Ana', role: 'Admin', status: 'ok' }]

const renderRows = jest.fn((rows: any[]) => rows.map((row, r) => (
  <div role='row' key={r}>
    <TableCell row={r} col={0}>{row.name}</TableCell>
    <TableCell row={r} col={1}>{row.role}</TableCell>
    <TableCell row={r} col={2}>{row.status}</TableCell>
  </div>
)))

const headers = (): string[] => screen.getAllByRole('columnheader').map(h => h.getAttribute('data-column-id') ?? '')
const cells = (): string[] => screen.getAllByRole('gridcell').map(c => c.textContent ?? '')

describe('tableLayout', () => {
  it('keeps per-id widths stable when the order changes', () => {
    const cols = titles.map(t => ({ id: t.key, width: t.width }))
    const a = calculateWidths(cols, 900, new Map())
    const reordered = moveItem(cols, 0, 2)
    const b = calculateWidths(reordered, 900, new Map())
    const byId = (list: typeof cols, widths: number[]): Record<string, number> => Object.fromEntries(list.map((c, i) => [c.id, widths[i]]))
    expect(byId(reordered, b)).toEqual(byId(cols, a))
    expect(a.reduce((n, w) => n + w, 0)).toBe(900)
  })

  it('applies hysteresis and treats non-draggable columns as barriers', () => {
    const cols = [{ id: 'a' }, { id: 'b' }, { id: 'c', draggable: false }, { id: 'd' }]
    const widths = [100, 100, 100, 100]
    expect(collisionIndex(cols, widths, 0, 0, 152)).toBe(0) // inside hysteresis band of b's center (150)
    expect(collisionIndex(cols, widths, 0, 0, 170)).toBe(1)
    expect(collisionIndex(cols, widths, 0, 1, 380)).toBe(1) // cannot cross c
  })

  it('resizes a pair without changing the total and respects limits', () => {
    const cols = [{ id: 'a' }, { id: 'b' }]
    expect(resizePair(cols, [200, 200], 0, 50)).toEqual([250, 150])
    expect(resizePair(cols, [200, 200], 0, 500)).toEqual([328, 72])
  })

  it('reconciles stored order with the current schema', () => {
    expect(reconcileOrder(['a', 'b', 'c'], ['c', 'x', 'a'])).toEqual(['c', 'a', 'b'])
  })
})

describe('Table bordered', () => {
  it('keeps its own border by default and drops it with bordered={false}', () => {
    const { container, rerender } = render(<Table titles={titles} data={data} renderBody={renderRows} />)
    const outer = container.firstElementChild as HTMLElement
    expect(outer.className).not.toMatch(/borderless/)
    rerender(<Table bordered={false} titles={titles} data={data} renderBody={renderRows} />)
    expect((container.firstElementChild as HTMLElement).className).toMatch(/borderless/)
  })
})

describe('Table column reorder', () => {
  beforeEach(() => renderRows.mockClear())

  it('moves header and body cells together with Alt+Arrow and reports the new layout', () => {
    const onColumnsChange = jest.fn()
    render(<Table titles={titles} data={data} renderBody={renderRows} onColumnsChange={onColumnsChange} />)
    expect(headers()).toEqual(['name', 'role', 'status'])
    const calls = renderRows.mock.calls.length

    fireEvent.keyDown(screen.getAllByRole('columnheader')[0], { key: 'ArrowRight', altKey: true })

    expect(headers()).toEqual(['role', 'name', 'status'])
    expect(cells()).toEqual(['Admin', 'Ana', 'ok'])
    expect(onColumnsChange).toHaveBeenCalledTimes(1)
    expect(onColumnsChange.mock.calls[0][0].map((c: { key: string }) => c.key)).toEqual(['role', 'name', 'status'])
    // Reordering only permutes the already rendered children; renderBody is not called again.
    expect(renderRows.mock.calls.length).toBe(calls)
  })

  it('drags a column with the pointer, fires drag callbacks and swallows the trailing click', () => {
    jest.useFakeTimers()
    const onColumnDragStart = jest.fn()
    const onColumnDragEnd = jest.fn()
    const clicked = jest.fn()
    render(
      <div onClick={clicked}>
        <Table titles={titles} data={data} renderBody={renderRows} onColumnDragStart={onColumnDragStart} onColumnDragEnd={onColumnDragEnd} />
      </div>
    )
    const first = screen.getAllByRole('columnheader')[0]
    // Default 960px viewport: name=280, role=560, status=120 → crossing role's center needs dx > ~430.

    fireEvent.pointerDown(first, { pointerId: 1, button: 0, isPrimary: true, clientX: 10, clientY: 10 })
    act(() => {
      window.dispatchEvent(pointer('pointermove', 500))
      jest.advanceTimersByTime(50)
    })
    expect(onColumnDragStart).toHaveBeenCalledWith({ columnId: 'name', index: 0 })

    act(() => {
      window.dispatchEvent(pointer('pointerup', 500))
    })
    fireEvent.click(first)
    expect(clicked).not.toHaveBeenCalled()
    expect(onColumnDragEnd).toHaveBeenCalledWith({ columnId: 'name', index: 0, to: 1, cancelled: false })
    expect(headers()).toEqual(['role', 'name', 'status'])

    act(() => { jest.runOnlyPendingTimers() })
    fireEvent.click(first)
    expect(clicked).toHaveBeenCalledTimes(1)
    jest.useRealTimers()
  })

  it('lands the dropped column without exposing an empty slot or the drop point', () => {
    jest.useFakeTimers()
    const calls: Array<{ element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions, animation: { cancel: jest.Mock, onfinish: (() => void) | null } }> = []
    const proto = HTMLElement.prototype as any
    const original = proto.animate
    proto.animate = function (this: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
      const call = { element: this, frames, options, animation: { cancel: jest.fn(), onfinish: null } }
      calls.push(call)
      return call.animation
    }
    try {
      render(<Table titles={titles} data={data} renderBody={renderRows} />)
      const first = screen.getAllByRole('columnheader')[0]
      fireEvent.pointerDown(first, { pointerId: 1, button: 0, isPrimary: true, clientX: 10, clientY: 10 })
      act(() => {
        window.dispatchEvent(pointer('pointermove', 500))
        jest.advanceTimersByTime(50)
      })
      act(() => { window.dispatchEvent(pointer('pointerup', 500)) })

      const landing = calls.find(call => call.element.className.includes('dragOverlay'))
      if (landing === undefined) throw new Error('landing animation not started')
      const arrival = Number(landing.frames[1].offset) * Number(landing.options.duration)
      expect(landing.options.easing).toBeUndefined()
      const contents = calls.filter(call => call.element.parentElement === first)
      expect(contents.length).toBeGreaterThan(0)
      contents.forEach(call => {
        expect(call.options.duration).toBeCloseTo(arrival)
        expect(call.options.fill).toBeUndefined()
      })

      let cancelledBeforeCommit = true
      act(() => {
        landing.animation.onfinish?.()
        cancelledBeforeCommit = landing.animation.cancel.mock.calls.length > 0
      })
      expect(cancelledBeforeCommit).toBe(false)
      expect(landing.animation.cancel).toHaveBeenCalled()
      expect(landing.element.isConnected).toBe(false)
    } finally {
      // Releases the one-shot click suppressor so it does not leak into the next test.
      act(() => { jest.runOnlyPendingTimers() })
      proto.animate = original
      jest.useRealTimers()
    }
  })

  it('shows the sort chosen outside the table and still reports header clicks', () => {
    const sortable = titles.map(title => ({ ...title, id: title.key, sortable: true }))
    let notices = 0
    const Host = (): React.ReactElement => {
      const [sort, setSort] = React.useState<TableSortChange[]>([])
      // Tabla y dueño avisándose sin fin colgarían la prueba: así falla.
      const store = (next: TableSortChange[]): void => {
        notices += 1
        if (notices > 20) throw new Error('onSortChange en bucle')
        setSort(next)
      }
      return (
        <>
          <button onClick={() => { setSort([{ id: 'role', key: 'role', direction: 1 }]) }}>Rol Z–A</button>
          <output>{sort.map(item => `${item.id}:${item.direction}`).join()}</output>
          <Table titles={sortable} data={data} renderBody={renderRows} sort={sort} onSortChange={store} />
        </>
      )
    }
    render(<Host />)
    fireEvent.click(screen.getByText('Rol Z–A'))
    expect(screen.getAllByRole('columnheader')[1]).toHaveAttribute('aria-sort', 'descending')
    fireEvent.click(screen.getByRole('button', { name: 'Ordenar Nombre ascendente' }))
    expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('aria-sort', 'ascending')
    expect(screen.getAllByRole('columnheader')[1]).not.toHaveAttribute('aria-sort')
    expect(document.querySelector('output')?.textContent).toBe('name:0')
  })

  it('un `sort` escrito en línea no vuelve a avisar en cada render', () => {
    const sortable = titles.map(title => ({ ...title, id: title.key, sortable: true }))
    const onSortChange = jest.fn()
    const view = (): React.ReactElement => <Table titles={sortable} data={data} renderBody={renderRows} sort={[{ id: 'role', key: 'role', direction: 1 }]} onSortChange={onSortChange} />
    const { rerender } = render(view())
    const calls = onSortChange.mock.calls.length
    rerender(view())
    rerender(view())
    expect(onSortChange).toHaveBeenCalledTimes(calls)
    expect(screen.getAllByRole('columnheader')[1]).toHaveAttribute('aria-sort', 'descending')
  })

  it('Escape cancels an active drag and keeps the original order', () => {
    jest.useFakeTimers()
    const onColumnDragEnd = jest.fn()
    render(<Table titles={titles} data={data} renderBody={renderRows} onColumnDragEnd={onColumnDragEnd} />)
    const first = screen.getAllByRole('columnheader')[0]
    fireEvent.pointerDown(first, { pointerId: 1, button: 0, isPrimary: true, clientX: 10, clientY: 10 })
    act(() => {
      window.dispatchEvent(pointer('pointermove', 900))
      jest.advanceTimersByTime(50)
    })
    act(() => { fireEvent.keyDown(window, { key: 'Escape' }) })
    expect(onColumnDragEnd).toHaveBeenCalledWith(expect.objectContaining({ columnId: 'name', cancelled: true, to: 0 }))
    expect(headers()).toEqual(['name', 'role', 'status'])
    jest.useRealTimers()
  })
})

describe('headerFitWidths', () => {
  it('reserves grip, title and inline controls for start-aligned headers', () => {
    expect(headerFitWidths({ titleWidth: 70, justify: 'flex-start', grip: true, sortable: true, format: false }))
      .toEqual({ compact: 16 + 12 + 70 + 54 + 4, mirror: 16 + 12 + 70 + 54 + 4 })
  })

  it('mirrors the floating reserve only for centered headers', () => {
    const centered = headerFitWidths({ titleWidth: 70, justify: 'center', grip: true, sortable: true, format: true })
    expect(centered.compact).toBe(16 + 12 + 70 + 80 + 4)
    expect(centered.mirror).toBe(16 + 80 + 70 + 80 + 4)
    const end = headerFitWidths({ titleWidth: 70, justify: 'flex-end', grip: false, sortable: true, format: false })
    expect(end.mirror).toBe(end.compact)
  })

  it('is a floor for automatic widths', () => {
    const fit = headerFitWidths({ titleWidth: 90, justify: 'flex-end', grip: true, sortable: true, format: false }).compact
    const widths = calculateWidths([{ id: 'a', minWidth: fit }, { id: 'b' }], 200, new Map(), 72, 1000)
    expect(widths[0]).toBeGreaterThanOrEqual(fit)
  })
})

describe('Table date formatting', () => {
  it('formats backend datetimes with a space before the offset', () => {
    const raw = '2026-12-12 05:14:22.123 -05:00'
    render(
      <Table
        titles={[{ name: 'Creado', key: 'createdAt', width: '1fr', dataType: 'datetime', displayFormat: 'timeSeconds' }]}
        data={[{ createdAt: raw }]}
        renderBody={(rows: any[]) => rows.map((row, r) => (
          <div role='row' key={r}><TableCell row={r} col={0}>{row.createdAt}</TableCell></div>
        ))}
      />
    )
    const [cell] = cells()
    expect(cell).not.toBe(raw)
    expect(cell).toMatch(/^\d{2}:\d{2}:\d{2}$/)
  })
  it('keeps the format menu open when only the height changes and closes it when the width changes', () => {
    const { innerWidth, innerHeight } = window
    render(
      <Table
        titles={[{ name: 'Creado', key: 'createdAt', width: '1fr', dataType: 'datetime' }]}
        data={[{ createdAt: '2026-12-12 05:14:22.123 -05:00' }]}
        renderBody={() => []}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar formato de Creado' }))
    try {
      Object.assign(window, { innerHeight: innerHeight - 336 })
      fireEvent(window, new Event('resize'))
      expect(screen.getByRole('menu', { name: 'Formato de Creado' })).toBeInTheDocument()

      Object.assign(window, { innerWidth: innerWidth + 200 })
      fireEvent(window, new Event('resize'))
      expect(screen.queryByRole('menu', { name: 'Formato de Creado' })).not.toBeInTheDocument()
    } finally {
      Object.assign(window, { innerWidth, innerHeight })
    }
  })
})
