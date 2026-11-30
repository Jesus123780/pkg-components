import { fireEvent, render } from '@testing-library/react'
import React from 'react'
import { DraggableComponent } from './index'

describe('DraggableComponent', () => {
  it('renders its children in a fixed, draggable container', () => {
    const { getByTestId, getByText } = render(<DraggableComponent><span>Contenido</span></DraggableComponent>)
    const element = getByTestId('draggable-element')
    expect(getByText('Contenido')).toBeInTheDocument()
    expect(element.style.position).toBe('fixed')
    expect(element.style.left).toBe('0px')
    expect(element.style.top).toBe('0px')
  })

  it('moves horizontally while dragging and stops on mouseup', () => {
    const { getByTestId } = render(<DraggableComponent moveX />)
    const element = getByTestId('draggable-element')

    fireEvent.mouseDown(element, { clientX: 10, clientY: 10 })
    fireEvent.mouseMove(window, { clientX: 60, clientY: 10 })
    expect(element.style.left).toBe('50px')

    fireEvent.mouseUp(window)
    fireEvent.mouseMove(window, { clientX: 200, clientY: 10 })
    expect(element.style.left).toBe('50px')
  })

  it('removes window listeners on unmount', () => {
    const remove = jest.spyOn(window, 'removeEventListener')
    const { unmount } = render(<DraggableComponent moveX />)
    unmount()
    expect(remove).toHaveBeenCalledWith('mousemove', expect.any(Function), false)
    expect(remove).toHaveBeenCalledWith('mouseup', expect.any(Function), false)
    remove.mockRestore()
  })
})
