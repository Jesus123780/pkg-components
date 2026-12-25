import { act, fireEvent, render, screen } from '@testing-library/react'

import { ScrollHints } from './ScrollHints'
import { hiddenLanes, nextScrollLeft } from './scrollHints.helpers'

const LANE = 300
const GAP = 10
const VIEW = 620

/** jsdom no maqueta: 4 columnas de 300 px en una vista de 620 px. */
const layOut = (region: HTMLElement): void => {
  const lanes = Array.from(region.querySelectorAll('section'))
  Object.defineProperty(region, 'clientWidth', { configurable: true, value: VIEW })
  Object.defineProperty(region, 'scrollWidth', { configurable: true, value: lanes.length * (LANE + GAP) - GAP })
  lanes.forEach((lane, index) => {
    lane.getBoundingClientRect = () => {
      const left = index * (LANE + GAP) - region.scrollLeft
      const rect: Partial<DOMRect> = { left, right: left + LANE }
      return rect as DOMRect
    }
  })
  region.scrollTo = ((options: ScrollToOptions) => {
    region.scrollLeft = options.left ?? 0
    fireEvent.scroll(region)
  }) as typeof region.scrollTo
}

const setup = (): HTMLElement => {
  render(
    <ScrollHints ariaLabel="Desplazar columnas" counts={[4, 0, 2, 1]} layoutKey="k">
      <div>{['a', 'b', 'c', 'd'].map(id => <section key={id}>{id}</section>)}</div>
    </ScrollHints>
  )
  const region = screen.getByRole('region', { name: 'Desplazar columnas' })
  layOut(region)
  act(() => { fireEvent.scroll(region) })
  return region
}

describe('ScrollHints', () => {
  it('sin contenido fuera de la vista no muestra avisos', () => {
    render(<ScrollHints ariaLabel="Desplazar columnas" counts={[1]} layoutKey="k"><div><section>a</section></div></ScrollHints>)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('al inicio avisa solo a la derecha, con columnas y tarjetas ocultas', () => {
    setup()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Ver más a la derecha: 2 columnas, 3 tarjetas' })).toHaveTextContent('3')
  })

  it('avanza una columna, avisa en ambos lados y al llegar al final conserva el foco en la región', () => {
    const region = setup()
    const right = screen.getByRole('button', { name: /derecha/ })
    right.focus()
    fireEvent.click(right)
    expect(region.scrollLeft).toBe(300)
    expect(screen.getByRole('button', { name: 'Ver más a la izquierda: 1 columna, 4 tarjetas' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /derecha/ }))
    expect(region.scrollLeft).toBe(610)
    expect(screen.queryByRole('button', { name: /derecha/ })).toBeNull()
    expect(region).toHaveFocus()
  })
})

describe('scrollHints.helpers', () => {
  it('un recorte menor al 25 % no cuenta la columna como oculta', () => {
    expect(hiddenLanes([{ start: -60, end: 240 }, { start: 250, end: 550 }], 500)).toEqual({ left: 0, right: 0 })
    expect(hiddenLanes([{ start: -90, end: 210 }, { start: 220, end: 520 }], 400)).toEqual({ left: 1, right: 1 })
  })

  it('una columna más ancha que la vista se recorre sin quedarse detenida', () => {
    const at = (scroll: number): Array<{ start: number, end: number }> => [{ start: -scroll, end: 300 - scroll }, { start: 310 - scroll, end: 610 - scroll }]
    expect(nextScrollLeft(at(0), 250, 0, 'right')).toBe(50)
    expect(nextScrollLeft(at(50), 250, 50, 'right')).toBe(310)
    expect(nextScrollLeft(at(310), 250, 310, 'right')).toBe(360)
    expect(nextScrollLeft(at(360), 250, 360, 'left')).toBe(310)
    expect(nextScrollLeft(at(310), 250, 310, 'left')).toBe(0)
  })
})
