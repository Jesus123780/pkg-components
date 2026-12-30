import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import React from 'react'

import { Options } from './index'

jest.mock('../../molecules', () => ({
  FinancialActivityList: () => null,
  ToggleSwitch: ({ label }: { label: string }) => <input type='checkbox' aria-label={label} />
}))

const subscription: PushSubscription = Object.create(null)

const renderOptions = (extra: Partial<React.ComponentProps<typeof Options>> = {}): ReturnType<typeof render> => render(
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

  it('push incompleto: distingue permiso, suscripción y servidor y ofrece una sola acción', () => {
    renderOptions({ userConsent: 'granted', userSubscription: subscription, pushServerSubscriptionId: null })
    fireEvent.click(screen.getByRole('button', { name: /Abrir notificaciones/ }))
    const steps = screen.getByRole('list', { name: 'Estado de la configuración' })
    expect(steps).toHaveTextContent('Permiso del navegadorListo')
    expect(steps).toHaveTextContent('Suscripción del dispositivoListo')
    expect(steps).toHaveTextContent('Registro en el servidorPendiente')
    expect(screen.getByRole('button', { name: 'Completar configuración' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Enviar prueba' })).not.toBeInTheDocument()
  })

  it('push activo: sin lista de pasos, solo la prueba', () => {
    renderOptions({ userConsent: 'granted', userSubscription: subscription, pushServerSubscriptionId: 'sub-1', onClickSendNotification: jest.fn() })
    fireEvent.click(screen.getByRole('button', { name: /Abrir notificaciones/ }))
    expect(screen.queryByRole('list', { name: 'Estado de la configuración' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar prueba' })).toBeEnabled()
  })

  it('en la aplicación de escritorio activa y prueba los avisos nativos, sin Web Push', () => {
    const control = { state: { supported: true, enabled: false }, busy: false, error: null, setEnabled: jest.fn(), sendTest: jest.fn() }
    const onClickEnablePushNotifications = jest.fn()
    const { unmount } = renderOptions({ desktopNotices: control, onClickEnablePushNotifications })
    fireEvent.click(screen.getByRole('button', { name: /Abrir notificaciones/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Activar avisos' }))
    expect(control.setEnabled).toHaveBeenCalledWith(true)
    expect(onClickEnablePushNotifications).not.toHaveBeenCalled()
    unmount()
    renderOptions({ desktopNotices: { ...control, state: { supported: true, enabled: true } } })
    fireEvent.click(screen.getByRole('button', { name: /Abrir notificaciones/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar prueba' }))
    expect(control.sendTest).toHaveBeenCalled()
  })

  it('tooltips en los iconos solo en escritorio', () => {
    const { unmount } = renderOptions({ countOrders: 2 })
    expect(screen.getAllByRole('tooltip', { hidden: true }).map(t => t.textContent)).toEqual(['Pedidos · 2 pendientes', 'Cerrar sesión', 'Centro de actividad', 'Cambiar a tema oscuro'])
    unmount()
    renderOptions({ compact: true })
    expect(screen.queryAllByRole('tooltip', { hidden: true })).toHaveLength(0)
  })
})
