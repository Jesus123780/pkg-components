import { fireEvent, render, screen, type RenderResult } from '@testing-library/react'
import React from 'react'
import { Tooltip } from './index'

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
      expect(window.getComputedStyle(anchor).zIndex).toBe('2147483647')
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
})
