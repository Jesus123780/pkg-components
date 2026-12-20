import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { StatusHistoryCard } from './index'

const item = { id: '1', fromStatusName: 'PENDIENTE', toStatusName: 'CONCLUIDA', movedBy: 'abcdef123456', movedByName: 'Ana', createdAt: '2026-12-04T11:56:00Z' }

describe('StatusHistoryCard', () => {
  it('muestra origen, destino, fecha y responsable', () => {
    render(<StatusHistoryCard items={[item]} />)
    expect(screen.getByText('PENDIENTE')).toBeTruthy()
    expect(screen.getByText(/CONCLUIDA/)).toBeTruthy()
    expect(screen.getByText('Ana')).toBeTruthy()
    expect(screen.getByText('1 cambio')).toBeTruthy()
  })

  it('muestra rol, estado laboral y enlace al perfil', () => {
    const onViewEmployee = jest.fn()
    render(<StatusHistoryCard onViewEmployee={onViewEmployee} items={[
      { ...item, id: 'a', actor: { isOwner: true, employment: 'ACTIVE', employeeId: 'emp-1' } },
      { ...item, id: 'b', movedByName: 'Luis', actor: { isOwner: false, employment: 'SUSPENDED', employeeId: 'emp-2' } },
      { ...item, id: 'c', movedByName: 'Eva', actor: { isOwner: false, employment: 'REVOKED', employeeId: null } },
      { ...item, id: 'd', movedByName: 'Zoe', actor: null }
    ]} />)
    expect(screen.getByText('Superadmin')).toBeTruthy()
    expect(screen.getAllByText('Empleado')).toHaveLength(1)
    expect(screen.getByText('Empleado suspendido')).toBeTruthy()
    expect(screen.getByText('Dado de baja')).toBeTruthy()
    expect(screen.getByText('Rol no disponible')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ver perfil de Ana' }))
    expect(onViewEmployee).toHaveBeenCalledWith('emp-1')
    expect(screen.queryByRole('button', { name: 'Ver perfil de Eva' })).toBeNull()
  })

  it('pinta cada estado con el color configurado y descarta valores inseguros', () => {
    render(<StatusHistoryCard items={[{ ...item, fromStatusColor: '#112233', fromStatusBackgroundColor: 'red; background:url(x)', toStatusColor: '#ffffff', toStatusBackgroundColor: '#0a7d3b' }]} />)
    const to = screen.getByText('CONCLUIDA').closest<HTMLElement>('[data-tone]')
    expect(to?.style.getPropertyValue('--status-bg')).toBe('#0a7d3b')
    expect(to?.style.getPropertyValue('--status-fg')).toBe('#ffffff')
    const from = screen.getByText('PENDIENTE').closest<HTMLElement>('[data-tone]')
    expect(from?.style.getPropertyValue('--status-fg')).toBe('#112233')
    expect(from?.style.getPropertyValue('--status-bg')).toBe('')
  })

  it('no ofrece el enlace sin manejador', () => {
    render(<StatusHistoryCard items={[{ ...item, actor: { isOwner: false, employment: 'ACTIVE', employeeId: 'emp-1' } }]} />)
    expect(screen.queryByRole('button', { name: /Ver perfil/ })).toBeNull()
  })

  it('usa un identificador acortado cuando no hay nombre', () => {
    render(<StatusHistoryCard items={[{ ...item, movedByName: null }]} />)
    expect(screen.getByText('Usuario abcdef12')).toBeTruthy()
  })

  it('estado vacío, error con reintento y paginación', () => {
    const onRetry = jest.fn()
    const onLoadMore = jest.fn()
    const { rerender } = render(<StatusHistoryCard items={[]} />)
    expect(screen.getByText('Esta orden aún no ha cambiado de estado.')).toBeTruthy()
    rerender(<StatusHistoryCard items={[item]} error='Falló' onRetry={onRetry} hasMore onLoadMore={onLoadMore} />)
    fireEvent.click(screen.getByText('Reintentar'))
    fireEvent.click(screen.getByText('Mostrar más cambios'))
    expect(onRetry).toHaveBeenCalled()
    expect(onLoadMore).toHaveBeenCalled()
  })
})

it('plegable: arranca cerrada, resume "Sin cambios" y alterna el detalle', () => {
  render(<StatusHistoryCard items={[]} collapsible />)
  const toggle = screen.getByRole('button', { name: /Cambios de estado/ })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(toggle).toHaveTextContent('Sin cambios')
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
})

it('plegable con cambios: resume "N cambios" y el cuerpo cerrado queda oculto e inerte', () => {
  render(<StatusHistoryCard items={[item, { ...item, id: '2' }]} collapsible />)
  const toggle = screen.getByRole('button', { name: /Cambios de estado/ })
  expect(toggle).toHaveTextContent('2 cambios')
  const body = document.getElementById(toggle.getAttribute('aria-controls') ?? '')
  expect(body).toHaveAttribute('aria-hidden', 'true')
  expect(body).toHaveAttribute('inert')
  fireEvent.click(toggle)
  expect(body).toHaveAttribute('aria-hidden', 'false')
  expect(body).not.toHaveAttribute('inert')
})

it('plegable con error y sin cambios: la cabecera dice "Error al cargar", nunca "Sin cambios"', () => {
  render(<StatusHistoryCard items={[]} error='Falló la consulta' collapsible />)
  const toggle = screen.getByRole('button', { name: /Cambios de estado/ })
  expect(toggle).toHaveTextContent('Error al cargar')
  expect(toggle).not.toHaveTextContent('Sin cambios')
})

it('plegable con cambios y recarga fallida: indica el error junto al conteo y lo oculta al abrir', () => {
  render(<StatusHistoryCard items={[item]} error='Falló la recarga' collapsible />)
  const toggle = screen.getByRole('button', { name: /Cambios de estado/ })
  expect(toggle).toHaveTextContent('1 cambio')
  expect(toggle).toHaveTextContent('Error al cargar')
  expect(toggle).not.toHaveTextContent('Sin cambios')
  const indicator = screen.getByText(/Error al cargar/)
  const countNode = screen.getByText('1 cambio')
  expect(indicator).toHaveAttribute('aria-hidden', 'false')
  fireEvent.click(toggle)
  expect(indicator).toHaveAttribute('aria-hidden', 'true')
  expect(countNode).toHaveAttribute('aria-hidden', 'true')
  expect(screen.getByRole('alert')).toHaveTextContent('Falló la recarga')
})

it('sin collapsible el conteo de cabecera sigue expuesto', () => {
  render(<StatusHistoryCard items={[item]} />)
  expect(screen.getByText('1 cambio')).not.toHaveAttribute('aria-hidden')
})

it('plegable vacío: "Sin cambios" se oculta al abrir', () => {
  render(<StatusHistoryCard items={[]} collapsible />)
  const summary = screen.getByText('Sin cambios')
  expect(summary).toHaveAttribute('aria-hidden', 'false')
  fireEvent.click(screen.getByRole('button', { name: /Cambios de estado/ }))
  expect(summary).toHaveAttribute('aria-hidden', 'true')
})
