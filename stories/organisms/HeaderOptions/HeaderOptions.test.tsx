import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import React from 'react'

import { Options } from './index'

jest.mock('../../molecules', () => ({
  FinancialActivityList: () => null,
  ThemeToggle: () => null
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
  it('opens from the trigger and closes with Escape while focus stays on it', () => {
    const { container } = renderOptions()
    const dialog = container.querySelector('[role="dialog"][aria-label="Centro de actividad"]') as HTMLElement
    expect(dialog).toHaveAttribute('aria-hidden', 'true')

    fireEvent.click(screen.getByRole('button', { name: /Abrir notificaciones/ }))
    expect(dialog).toHaveAttribute('aria-hidden', 'false')

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(dialog).toHaveAttribute('aria-hidden', 'true')
  })

  it('links the settings shortcut to settingsHref', () => {
    renderOptions()
    expect(screen.getByRole('link', { hidden: true, name: /Configuración/ })).toHaveAttribute('href', '/configuration')
  })

  it('hides orders, activity center and settings when the role has no access', () => {
    renderOptions({ showOrders: false, showActivity: false, settingsHref: null })
    expect(screen.queryByRole('button', { name: /Abrir pedidos/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Abrir notificaciones/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { hidden: true, name: /Configuración/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
  })

  it('keeps the activity center without the financial list', () => {
    renderOptions({ showFinancialActivity: false })
    expect(screen.getByRole('button', { name: /Abrir pedidos/ })).toBeInTheDocument()
    expect(screen.queryByText('Actividad financiera')).not.toBeInTheDocument()
  })
})
