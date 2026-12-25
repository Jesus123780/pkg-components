import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { inferReportPreset, ReportDateRangePicker, resolvePreset } from './index'

const today = resolvePreset('today')

it('without value shows the empty label and no preset', () => {
  render(<ReportDateRangePicker label='' onChange={jest.fn()} onClear={jest.fn()} value={null} />)
  const trigger = screen.getByRole('button', { name: /Todas las fechas/ })
  expect(trigger).toHaveTextContent('Todas las fechas')
  expect(trigger).not.toHaveTextContent('Hoy')
})

it('a single day is shown once with its preset name', () => {
  render(<ReportDateRangePicker label='' onChange={jest.fn()} value={{ ...today, preset: 'custom' }} />)
  const trigger = screen.getByRole('button', { name: /Cambiar periodo/ })
  expect(trigger.textContent).not.toMatch(/—/)
  expect(trigger).toHaveTextContent('Hoy')
})

it('applies the "all dates" option through onClear', () => {
  const onClear = jest.fn()
  const onChange = jest.fn()
  render(<ReportDateRangePicker label='' onChange={onChange} onClear={onClear} value={{ ...today, preset: 'today' }} />)
  fireEvent.click(screen.getByRole('button', { name: /Cambiar periodo/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Todas las fechas' }))
  fireEvent.click(screen.getByRole('button', { name: /Aplicar periodo/ }))
  expect(onClear).toHaveBeenCalledTimes(1)
  expect(onChange).not.toHaveBeenCalled()
})

it('from empty, picking a preset applies a range', () => {
  const onChange = jest.fn()
  render(<ReportDateRangePicker label='' onChange={onChange} onClear={jest.fn()} value={null} />)
  fireEvent.click(screen.getByRole('button', { name: /Cambiar periodo/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Ayer' }))
  fireEvent.click(screen.getByRole('button', { name: /Aplicar periodo/ }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ preset: 'yesterday' }))
})

it('inferReportPreset names ranges stored as dates', () => {
  expect(inferReportPreset(resolvePreset('last7'))).toBe('last7')
  expect(inferReportPreset({ startDate: new Date(2020, 0, 3), endDate: new Date(2020, 0, 9) })).toBe('custom')
})

describe('a preset or "all dates" restarts a half-made selection', () => {
  beforeEach(() => { jest.useFakeTimers().setSystemTime(new Date(2026, 11, 24, 10)) })
  afterEach(() => { jest.useRealTimers() })

  it.each(['Hoy', 'Todas las fechas'])('%s', (option) => {
    const onChange = jest.fn()
    render(<ReportDateRangePicker label='' onChange={onChange} onClear={jest.fn()} value={{ ...resolvePreset('today'), preset: 'today' }} />)
    fireEvent.click(screen.getByRole('button', { name: /Cambiar periodo/ }))
    fireEvent.click(screen.getByRole('button', { name: '24 de diciembre de 2026' }))
    fireEvent.click(screen.getByRole('button', { name: option }))
    fireEvent.click(screen.getByRole('button', { name: '10 de diciembre de 2026' }))
    fireEvent.click(screen.getByRole('button', { name: /Aplicar periodo/ }))
    expect(onChange).toHaveBeenCalledWith({ startDate: new Date(2026, 11, 10), endDate: new Date(2026, 11, 10), preset: 'custom' })
  })
})
