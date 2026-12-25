import '@testing-library/jest-dom'
import { render } from '@testing-library/react'
import React from 'react'

import { ResisesColumns } from './index'

const renderRoot = (props = {}): Element | null => render(
  <ResisesColumns {...props}>
    <div>Uno</div>
    <div>Dos</div>
  </ResisesColumns>
).container.firstElementChild

describe('ResisesColumns', () => {
  it('stacks the columns on mobile only when asked to', () => {
    expect(renderRoot({ stackOnMobile: true })).toHaveClass('column-container', 'stack-mobile')
  })

  it('keeps the columns side by side by default', () => {
    const root = renderRoot()
    expect(root).toHaveClass('column-container')
    expect(root).not.toHaveClass('stack-mobile')
  })
})
