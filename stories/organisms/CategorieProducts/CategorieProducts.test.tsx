import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { CategoriesProducts } from './index'

jest.mock('../../molecules/Slider', () => ({ Carousel: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }))

const data = [{ carProId: 'c1', pName: 'Bebidas', totalCount: 3 }, { carProId: 'c2', pName: 'Lácteos', checked: true }]

describe('CategoriesProducts', () => {
  it('muestra el conteo por defecto y marca la seleccionada', () => {
    const onSelect = jest.fn()
    render(<CategoriesProducts breakpoints={{}} data={data} handleChangeCheck={onSelect} />)
    expect(screen.getByRole('button', { name: /Bebidas/ })).toHaveTextContent('3 productos')
    expect(screen.getByRole('button', { name: /Lácteos/ })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Bebidas/ }))
    expect(onSelect).toHaveBeenCalledWith('c1')
  })

  it('showCount=false oculta el conteo', () => {
    render(<CategoriesProducts breakpoints={{}} data={data} handleChangeCheck={jest.fn()} showCount={false} />)
    expect(screen.queryByText(/productos?$/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Bebidas' })).toBeInTheDocument()
  })
})
