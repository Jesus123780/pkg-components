import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { Options } from './index'

jest.mock('../../molecules', () => ({
  FinancialActivityList: () => null,
  ThemeToggle: () => null
}))

const renderOptions = () => render(
  <Options
    countOrders={0}
    onClickLogout={jest.fn()}
    pushNotificationSupported
    setIsOpenOrder={jest.fn()}
    settingsHref='/configuration'
    theme='light'
    toggleTheme={jest.fn()}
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
})
