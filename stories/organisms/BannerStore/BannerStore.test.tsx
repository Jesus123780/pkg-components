import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { BannerStore } from './index'

describe('BannerStore: eliminar logo', () => {
  const base = { isEdit: true, isTablet: false, srcLogo: '/api/images/logo.png', store: { storeName: 'Tienda' } }

  it('el botón va dentro de la caja del logo y ejecuta la eliminación', () => {
    const handleDeleteLogo = jest.fn()
    const { container } = render(<BannerStore {...base} handleDeleteLogo={handleDeleteLogo} hasLogo />)
    const button = screen.getByRole('button', { name: 'Eliminar logo' })
    expect(container.querySelector('.logo')).toContainElement(button)
    fireEvent.click(button)
    expect(handleDeleteLogo).toHaveBeenCalledTimes(1)
  })

  it('sin logo, o sin edición, no se ofrece', () => {
    const { rerender } = render(<BannerStore {...base} hasLogo={false} />)
    expect(screen.queryByRole('button', { name: 'Eliminar logo' })).toBeNull()
    rerender(<BannerStore {...base} hasLogo isEdit={false} />)
    expect(screen.queryByRole('button', { name: 'Eliminar logo' })).toBeNull()
  })
})
