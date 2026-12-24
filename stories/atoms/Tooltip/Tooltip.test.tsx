import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, render, screen, type RenderResult } from '@testing-library/react'
import React from 'react'
import { Tooltip, viewportShift } from './index'

describe('Tooltip', () => {
  it('should render the tooltip with given text', () => {
    const { getByText } = render(
      <Tooltip text='This is a tooltip'>
        <button>Hover me</button>
      </Tooltip>
    )
    expect(getByText('This is a tooltip'))
  })

  describe('portal mode', () => {
    const renderPortal = (): RenderResult => render(
      <div data-testid='clipping' style={{ overflow: 'hidden' }}>
        <Tooltip portal text='Edit client'>
          <button>Edit</button>
        </Tooltip>
      </div>
    )

    it('stays out of the DOM until the trigger is hovered', () => {
      renderPortal()
      expect(screen.queryByRole('tooltip')).toBeNull()
    })

    it('renders in document.body, outside the clipping container', () => {
      renderPortal()
      fireEvent.mouseEnter(screen.getByText('Edit'))

      const tooltip = screen.getByRole('tooltip')
      expect(tooltip.textContent).toBe('Edit client')
      expect(screen.getByTestId('clipping').contains(tooltip)).toBe(false)
      expect(document.body.contains(tooltip)).toBe(true)
    })

    it('queda por encima de paneles y modales (z-index máximo)', () => {
      renderPortal()
      fireEvent.mouseEnter(screen.getByText('Edit'))
      const anchor = screen.getByRole('tooltip').parentElement
      if (anchor == null) throw new Error('tooltip sin contenedor')
      // jsdom no aplica CSS Modules: se comprueba la clase y la regla que le da el z-index.
      expect(anchor).toHaveClass('portalAnchor')
      expect(anchor.parentElement).toBe(document.body)
      const css = readFileSync(join(__dirname, 'styles.module.css'), 'utf8')
      expect(/\.portalAnchor\s*\{[^}]*\}/.exec(css)?.[0]).toContain('z-index: 2147483647;')
    })

    it('closes on mouse leave, on blur and on scroll', () => {
      renderPortal()
      const trigger = screen.getByText('Edit')

      fireEvent.mouseEnter(trigger)
      fireEvent.mouseLeave(trigger)
      expect(screen.queryByRole('tooltip')).toBeNull()

      fireEvent.focus(trigger)
      expect(screen.getByRole('tooltip')).toBeTruthy()
      fireEvent.blur(trigger)
      expect(screen.queryByRole('tooltip')).toBeNull()

      fireEvent.mouseEnter(trigger)
      fireEvent.scroll(window)
      expect(screen.queryByRole('tooltip')).toBeNull()
    })

    it('links the trigger to the tooltip for assistive tech', () => {
      renderPortal()
      const trigger = screen.getByText('Edit')
      fireEvent.mouseEnter(trigger)
      expect(trigger.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip').id)
    })
  })

  it('envuelve un texto en un span enfocable descrito por el tooltip', () => {
    render(<Tooltip text='Impuestos incluidos'>IVA incluido</Tooltip>)
    const trigger = screen.getByText('IVA incluido')
    expect(trigger.tagName).toBe('SPAN')
    expect(trigger).toHaveAttribute('tabindex', '0')
    expect(trigger.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip', { hidden: true }).id)
  })

  describe('dentro de la ventana', () => {
    it('no mueve un tooltip que cabe', () => {
      expect(viewportShift(100, 320, 1280)).toBe(0)
    })

    it('corre hacia la izquierda el que se sale por la derecha y hacia la derecha el que se sale por la izquierda', () => {
      expect(viewportShift(1150, 1370, 1280)).toBe(-98)
      expect(viewportShift(-40, 180, 1280)).toBe(48)
    })

    it('si es más ancho que la ventana se pega al borde izquierdo', () => {
      expect(viewportShift(-20, 400, 360)).toBe(28)
    })

    it('aplica el desplazamiento al tooltip del portal y conserva el vínculo con el disparador', () => {
      Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1280 })
      const rect = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        return (this.getAttribute('role') === 'tooltip'
          ? { left: 1150, right: 1370, top: 10, bottom: 60, width: 220, height: 50, x: 1150, y: 10, toJSON: () => ({}) }
          : { left: 1250, right: 1270, top: 70, bottom: 90, width: 20, height: 20, x: 1250, y: 70, toJSON: () => ({}) }) as DOMRect
      })
      try {
        render(<Tooltip portal text='Texto largo junto al borde'><button>Info</button></Tooltip>)
        fireEvent.mouseEnter(screen.getByRole('button', { name: 'Info' }))
        expect(screen.getByRole('tooltip').style.getPropertyValue('--tooltip-shift')).toBe('-98px')
      } finally {
        rect.mockRestore()
      }
    })
  })
})
