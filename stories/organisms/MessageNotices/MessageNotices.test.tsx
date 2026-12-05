import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { MessageNotices } from './index'

jest.mock('../../atoms/Icon', () => ({ Icon: () => null }))

const notice = { id: 'm1', sender: 'Ana', detail: '300 999 8877', text: 'Hola <b>T-61449539</b>', time: '10:42' }

it('muestra quién escribió y el texto tal cual (sin interpretar HTML); cerrar avisa su id', () => {
  const onDismiss = jest.fn()
  const { container } = render(<MessageNotices notices={[notice]} onDismiss={onDismiss} />)
  expect(screen.getByRole('article', { name: 'Mensaje de Ana' })).toBeTruthy()
  expect(screen.getByText('300 999 8877 · 10:42')).toBeTruthy()
  expect(screen.getByText('Hola <b>T-61449539</b>')).toBeTruthy()
  expect(container.querySelector('b')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar mensaje de Ana' }))
  expect(onDismiss).toHaveBeenCalledWith('m1')
})

it('venta: buscando, encontrada con resumen y "Ver venta", o el motivo si no está', () => {
  const onViewSale = jest.fn()
  const { rerender } = render(<MessageNotices notices={[{ ...notice, sale: { code: 'T-61449539', state: 'loading' } }]} onDismiss={jest.fn()} onViewSale={onViewSale} />)
  expect(screen.getByRole('status').textContent).toBe('Buscando la venta T-61449539…')
  expect(screen.queryByText('Ver venta')).toBeNull()

  rerender(<MessageNotices notices={[{ ...notice, sale: { code: 'T-61449539', state: 'found', summary: ['$ 45.000', 'Concluida'] } }]} onDismiss={jest.fn()} onViewSale={onViewSale} />)
  expect(screen.getByText('Venta T-61449539')).toBeTruthy()
  expect(screen.getByText('Concluida')).toBeTruthy()
  fireEvent.click(screen.getByText('Ver venta'))
  expect(onViewSale).toHaveBeenCalledWith('T-61449539')

  rerender(<MessageNotices notices={[{ ...notice, sale: { code: 'T-61449539', state: 'missing', reason: 'No encontramos la venta.' } }]} onDismiss={jest.fn()} onViewSale={onViewSale} />)
  expect(screen.getByText('No encontramos la venta.')).toBeTruthy()
  expect(screen.queryByText('Ver venta')).toBeNull()
})

it('sin permiso para abrir ventas: resume pero no ofrece "Ver venta"; sin avisos no ocupa pantalla', () => {
  const { container, rerender } = render(<MessageNotices notices={[{ ...notice, sale: { code: 'T-1', state: 'found', summary: [] } }]} onDismiss={jest.fn()} />)
  expect(screen.queryByText('Ver venta')).toBeNull()
  rerender(<MessageNotices notices={[]} onDismiss={jest.fn()} />)
  expect(container.innerHTML).toBe('')
})
