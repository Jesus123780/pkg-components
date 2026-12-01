/**
 * @file IconDelete.test.tsx
 * @description IconDelete debe propagar style/width/height al <svg> y
 * conservar su color por defecto.
 */

import { render } from '@testing-library/react'
import '@testing-library/jest-dom'
import { IconDelete } from './index'
import { Icon } from '../../stories/atoms/Icon'

describe('IconDelete', () => {
  it('usa #FF4242 como fill por defecto y size 24', () => {
    const { container } = render(<IconDelete />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '24')
    expect(svg).toHaveAttribute('height', '24')
    expect(container.querySelector('path')).toHaveAttribute('fill', '#FF4242')
  })

  it('oculta el svg a lectores de pantalla y del foco', () => {
    const { container } = render(<IconDelete />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
  })

  it('aplica color recibido al fill', () => {
    const { container } = render(<IconDelete color='#123456' />)
    expect(container.querySelector('path')).toHaveAttribute('fill', '#123456')
  })

  it('propaga style, width y height al svg (width/height priman sobre size)', () => {
    const { container } = render(
      <IconDelete size={18} width={30} height={40} style={{ cursor: 'inherit' }} />
    )
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '30')
    expect(svg).toHaveAttribute('height', '40')
    expect(svg).toHaveStyle({ cursor: 'inherit' })
  })

  it('recibe el cursor pointer que inyecta el átomo Icon', () => {
    const { container } = render(<Icon icon='IconDelete' size={20} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '20')
    expect(svg).toHaveStyle({ cursor: 'pointer' })
  })
})
