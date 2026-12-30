import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import packageJson from '../../../package.json'
import { AsideSystemPanel } from './AsideSystemPanel'

// El barrel arrastra imágenes que Jest no procesa; se usan los componentes reales por su ruta.
jest.mock('../../molecules', () => ({
  ...jest.requireActual('../../molecules/Acordion'),
  ...jest.requireActual('../../molecules/Pulse'),
  ...jest.requireActual('../../molecules/ToggleSwitch')
}))

const renderPanel = (props: Partial<React.ComponentProps<typeof AsideSystemPanel>> = {}): jest.Mock => {
  const onEditingChange = jest.fn()
  render(
    <AsideSystemPanel
      connected
      version='1.0.24'
      logicalVersion='1.15.13'
      canEditMenu
      editing={false}
      editToggleId='edit'
      onEditingChange={onEditingChange}
      {...props}
    />
  )
  return onEditingChange
}

it('inicia contraído y despliega las versiones de interfaz y lógica', () => {
  renderPanel()
  const trigger = screen.getByRole('button', { name: /Conectado\s*Versión v1\.0\.24/ })
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(trigger)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByText('Interfaz').nextElementSibling).toHaveTextContent(packageJson.version)
  expect(screen.getByText('Lógica').nextElementSibling).toHaveTextContent('1.15.13')
})

it('muestra el estado desconectado', () => {
  renderPanel({ connected: false })
  expect(screen.getByRole('button', { name: /^Desconectado/ })).toBeInTheDocument()
})

it('el interruptor avisa el cambio', () => {
  const onEditingChange = renderPanel()
  fireEvent.click(screen.getByRole('switch', { name: 'Editar menú' }))
  expect(onEditingChange).toHaveBeenCalledWith(true)
})

it('sin permiso no muestra el interruptor', () => {
  renderPanel({ canEditMenu: false })
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()
})
