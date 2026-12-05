import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import React from 'react'

import { Options } from './index'

jest.mock('../../molecules', () => ({
  FinancialActivityList: () => null,
  ToggleSwitch: ({ label }: { label: string }) => <input type='checkbox' aria-label={label} />
}))

const renderOptions = (extra: Partial<React.ComponentProps<typeof Options>> = {}) => render(
  <Options
    countOrders={0}
    onClickLogout={jest.fn()}
    pushNotificationSupported
    setIsOpenOrder={jest.fn()}
    settingsHref='/configuration'
    theme='light'
    toggleTheme={jest.fn()}
    {...extra}
  />
)

describe('HeaderOptions activity panel', () => {
  it('moves focus into the panel and restores it on Escape', () => {
    renderOptions()
    const trigger = screen.getByRole('button', { name: /Abrir notificaciones/ })
    expect(screen.queryByRole('dialog', { name: 'Centro de actividad' })).not.toBeInTheDocument()

    fireEvent.click(trigger)
    expect(screen.getByRole('dialog', { name: 'Centro de actividad' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Cerrar panel' })).toHaveFocus()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Centro de actividad' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('places settings, theme and sign-out in the compact activity panel', () => {
    renderOptions({ compact: true })
    fireEvent.click(screen.getByRole('button', { name: /Abrir notificaciones/ }))
    expect(screen.getByRole('link', { name: /Configuración/ })).toHaveAttribute('href', '/configuration')
    expect(screen.getByRole('checkbox', { name: 'Tema oscuro' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
  })

  it('keeps theme and sign-out available without exposing restricted actions', () => {
    renderOptions({ compact: true, showOrders: false, showActivity: false, settingsHref: null })
    fireEvent.click(screen.getByRole('button', { name: 'Abrir acciones del encabezado' }))
    expect(screen.queryByRole('button', { name: /Abrir pedidos/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Notificaciones push')).not.toBeInTheDocument()
    expect(screen.queryByText('Actividad financiera')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Configuración/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
  })

  it('keeps theme and sign-out in the desktop header', () => {
    renderOptions()
    expect(screen.getByRole('checkbox', { name: 'Tema oscuro' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /Abrir notificaciones/ }))
    const panel = screen.getByRole('dialog', { name: 'Centro de actividad' })
    expect(panel).not.toHaveTextContent('Cerrar sesión')
  })

  it('keeps the activity center without the financial list', () => {
    renderOptions({ showFinancialActivity: false })
    expect(screen.getByRole('button', { name: /Abrir pedidos/ })).toBeInTheDocument()
    expect(screen.queryByText('Actividad financiera')).not.toBeInTheDocument()
  })
})
