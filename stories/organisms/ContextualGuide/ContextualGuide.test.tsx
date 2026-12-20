import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { ContextualGuide } from './index'
import { guideActions, guideInsights, guideJourneys, guideShortcuts, guideTips } from './fixtures'

const base = {
  ariaLabel: 'Guía de facturas',
  summary: 'Aquí registras la factura del proveedor.',
  journeysTitle: 'Formas de registrar una compra',
  journeys: guideJourneys,
  currentStepId: 'invoices',
  insights: guideInsights,
  actions: guideActions,
  shortcuts: guideShortcuts,
  tips: guideTips
}

it('closed shows only the summary and asks the caller to open', () => {
  const onExpandedChange = jest.fn()
  render(<ContextualGuide {...base} expanded={false} onExpandedChange={onExpandedChange} />)
  const toggle = screen.getByRole('button', { name: '¿Cómo funciona?' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByText('Formas de registrar una compra')).not.toBeVisible()
  fireEvent.click(toggle)
  expect(onExpandedChange).toHaveBeenCalledWith(true)
})

it('marks the current stage in each journey and keeps skipped stages out of navigation', () => {
  render(<ContextualGuide {...base} expanded onExpandedChange={jest.fn()} />)
  const order = screen.getByRole('list', { name: 'Con orden de compra' })
  const direct = screen.getByRole('list', { name: 'Compra directa' })
  expect(within(order).getByRole('link', { name: /Factura/ })).toHaveAttribute('aria-current', 'step')
  expect(within(order).getByRole('link', { name: /Orden/ })).toHaveAttribute('href', '#orders')
  expect(within(direct).getAllByRole('link')).toHaveLength(2)
  expect(within(direct).getByRole('link', { name: /Factura/ })).toHaveAttribute('aria-current', 'step')
  expect(screen.getAllByText('Estás aquí')).toHaveLength(2)
})

it('reveals insight details and frequent situations on demand', () => {
  render(<ContextualGuide {...base} expanded onExpandedChange={jest.fn()} />)
  const detail = screen.getByText('Facturar lo ya recibido no vuelve a sumarlo.')
  expect(detail).not.toBeVisible()
  const insight = screen.getByRole('heading', { name: '¿Qué pasa con mi inventario?' }).closest('li') as HTMLElement
  fireEvent.click(within(insight).getByRole('button', { name: /Ver más/ }))
  expect(detail).toBeVisible()

  const tip = screen.getByText('Registra una nota crédito sobre la factura.')
  expect(tip).not.toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /Situaciones frecuentes \(1\)/ }))
  expect(tip).toBeVisible()
})

it('runs in-page actions and renders shortcuts without destination as text', () => {
  const onClick = jest.fn()
  render(<ContextualGuide {...base} actions={[{ ...guideActions[0], onClick }]} currentShortcutId='valuation' expanded onExpandedChange={jest.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: /Registrar una factura/ }))
  expect(onClick).toHaveBeenCalledTimes(1)
  const related = screen.getByRole('navigation', { name: 'Relacionado' })
  expect(within(related).getByRole('link', { name: 'Valoración' })).toHaveAttribute('aria-current', 'page')
  expect(within(related).queryByRole('link', { name: 'Recetas' })).toBeNull()
})
