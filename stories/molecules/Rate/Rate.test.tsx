import React from 'react'
import { fireEvent, render } from '@testing-library/react'
import { Rate } from './index'

describe('Rate', () => {
  it('renders the five default stars used by LateralStoreInfo and reports the selected rating', () => {
    const onRating = jest.fn()
    const { container } = render(<Rate rating={0} onRating={onRating} />)
    const stars = container.querySelectorAll('polygon')
    expect(stars).toHaveLength(5)
    expect(stars[0].getAttribute('fill')).toBe('#DCDCDC')
    fireEvent.mouseEnter(stars[2])
    expect(stars[2].getAttribute('fill')).toBe('#ffbc00')
    expect(stars[3].getAttribute('fill')).toBe('#DCDCDC')
    fireEvent.click(stars[2])
    expect(onRating).toHaveBeenCalledWith(3)
    fireEvent.mouseLeave(stars[2])
    expect(stars[2].getAttribute('fill')).toBe('#DCDCDC')
  })

  it('respects custom colors and count when hover is disabled', () => {
    const { container } = render(
      <Rate count={2} rating={1} color={{ filled: 'gold', unfilled: 'gray' }} noHover />
    )
    const stars = container.querySelectorAll('polygon')
    expect(stars).toHaveLength(2)
    fireEvent.mouseEnter(stars[1])
    expect(stars[0].getAttribute('fill')).toBe('gold')
    expect(stars[1].getAttribute('fill')).toBe('gray')
  })
})
