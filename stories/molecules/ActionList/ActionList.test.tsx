import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { ActionList, ActionListItem } from './index'

jest.mock('../../atoms/Icon', () => ({ Icon: () => null }))

it('cada acción es un botón con nombre y descripción, dentro de un grupo con nombre', () => {
  const onImport = jest.fn()
  render(
    <ActionList label='Acciones de WhatsApp'>
      <ActionListItem icon='IconPlusUser' label='Importar' description='Tú eliges cuáles.' onClick={onImport} />
      <ActionListItem icon='IconLogout' tone='danger' label='Desvincular' onClick={jest.fn()} disabled />
    </ActionList>
  )
  expect(screen.getByRole('region', { name: 'Acciones de WhatsApp' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Importar Tú eliges cuáles\./ }))
  expect(onImport).toHaveBeenCalledTimes(1)
  expect((screen.getByRole('button', { name: /Desvincular/ })).disabled).toBe(true)
  // identity-obj-proxy maps CSS module classes to their own names.
  expect(screen.getByRole('button', { name: /Desvincular/ }).className).toBe('buttonDanger')
  expect(screen.getByRole('button', { name: /Importar/ }).className).toBe('button')
})
