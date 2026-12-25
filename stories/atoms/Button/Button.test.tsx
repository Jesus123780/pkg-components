import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { Button } from './index'

describe('Button', () => {
  it('no anula en línea el foco visible', () => {
    render(<Button type='button'>Guardar</Button>)
    expect(screen.getByRole('button', { name: 'Guardar' }).style.outline).toBe('')
  })

  it('combina el tono destructivo con la jerarquía sin pasar la propiedad al DOM', () => {
    const onClick = jest.fn()
    render(<Button destructive primary type='button' onClick={onClick}>Anular</Button>)
    const action = screen.getByRole('button', { name: 'Anular' })
    expect(action).toHaveClass('button--destructive', 'button--primary')
    expect(action).not.toHaveAttribute('destructive')
    fireEvent.click(action)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('respeta disabled y conserva el estilo secundario por defecto', () => {
    const onClick = jest.fn()
    render(<>
      <Button destructive disabled border='none' type='button' onClick={onClick}>Eliminar</Button>
      <Button type='button'>Volver</Button>
    </>)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onClick).not.toHaveBeenCalled()
    const back = screen.getByRole('button', { name: 'Volver' })
    expect(back).toHaveClass('button--secondary')
    expect(back).not.toHaveClass('button--destructive')
  })

  it('neutral reemplaza el estilo secundario sin forzar el color de marca ni pasar la propiedad al DOM', () => {
    render(<Button neutral iconName='time' size='small' type='button'>Ahora</Button>)
    const now = screen.getByRole('button', { name: 'Ahora' })
    expect(now).toHaveClass('button--neutral')
    expect(now).not.toHaveClass('button--secondary')
    expect(now).not.toHaveAttribute('neutral')
    expect(now.style.color).toBe('')
  })

  it('aria-disabled se ve deshabilitado pero conserva el clic', () => {
    const onClick = jest.fn()
    render(<Button aria-disabled primary type='button' onClick={onClick}>Continuar</Button>)
    const button = screen.getByRole('button', { name: 'Continuar' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).not.toBeDisabled()
    expect(button).toHaveStyle({ cursor: 'not-allowed' })
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('con icono agrupa icono y texto en el centro; justifyContent explícito se respeta', () => {
    const { rerender } = render(<Button iconName='IconReload' type='button'>Reintentar</Button>)
    const content = (): Element | null => screen.getByRole('button', { name: 'Reintentar' }).firstElementChild
    expect(content()).toHaveStyle({ justifyContent: 'center' })
    rerender(<Button iconName='IconReload' styles={{ justifyContent: 'space-between' }} type='button'>Reintentar</Button>)
    expect(content()).toHaveStyle({ justifyContent: 'space-between' })
  })
})
