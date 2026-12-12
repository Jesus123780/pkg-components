import { fireEvent, render, screen } from '@testing-library/react'
import React, { useState } from 'react'

import { ContactImportList, type ContactImportItem } from './index'

const ITEMS: ContactImportItem[] = [
  { id: 'a', label: 'Ana Pérez', detail: '300 111 2233' },
  { id: 'b', label: 'Carlos', detail: '300 444 5566', tag: 'Solo chat' },
  { id: 'c', label: 'Laura', detail: '300 777 8899', disabled: true, disabledReason: 'Ya es cliente' }
]

const Harness = ({ max, onChange }: { max?: number, onChange?: (ids: string[]) => void }) => {
  const [selected, setSelected] = useState<string[]>([])
  return <ContactImportList items={ITEMS} selected={selected} maxSelected={max} onChange={ids => { setSelected(ids); onChange?.(ids) }} />
}

it('seleccionar todos omite los que ya son clientes y se puede deshacer', () => {
  const onChange = jest.fn()
  render(<Harness onChange={onChange} />)
  fireEvent.click(screen.getByLabelText('Seleccionar todos (2)'))
  expect(onChange).toHaveBeenLastCalledWith(['a', 'b'])
  expect(screen.getByText('2 seleccionados')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Seleccionar todos (2)'))
  expect(onChange).toHaveBeenLastCalledWith([])
})

it('un contacto ya cliente no se puede marcar y muestra el motivo', () => {
  render(<Harness />)
  const laura = screen.getByRole('checkbox', { name: /Laura/ })
  expect(laura.disabled).toBe(true)
  expect(screen.getByText('Ya es cliente')).toBeTruthy()
})

it('busca por nombre sin tildes o por dígitos del número', () => {
  render(<Harness />)
  const search = screen.getByLabelText('Buscar por nombre o número')
  fireEvent.change(search, { target: { value: 'perez' } })
  expect(screen.getByText('Ana Pérez')).toBeTruthy()
  expect(screen.queryByText('Carlos')).toBeNull()
  fireEvent.change(search, { target: { value: '444 55' } })
  expect(screen.getByText('Carlos')).toBeTruthy()
  expect(screen.queryByText('Ana Pérez')).toBeNull()
  fireEvent.change(search, { target: { value: 'zzz' } })
  expect(screen.getByText('No hay contactos para mostrar.')).toBeTruthy()
})

it('respeta el máximo de selección', () => {
  const onChange = jest.fn()
  render(<Harness max={1} onChange={onChange} />)
  fireEvent.click(screen.getByLabelText('Seleccionar todos (2)'))
  expect(onChange).toHaveBeenLastCalledWith(['a'])
  expect((screen.getByRole('checkbox', { name: /Carlos/ })).disabled).toBe(true)
})

it('selección única: elegir otro reemplaza al anterior y no hay "seleccionar todos"', () => {
  const onChange = jest.fn()
  const Single = () => {
    const [selected, setSelected] = useState<string[]>([])
    return <ContactImportList items={ITEMS} selected={selected} selectionMode='single' onChange={ids => { setSelected(ids); onChange(ids) }} />
  }
  render(<Single />)
  expect(screen.queryByLabelText(/Seleccionar todos/)).toBeNull()
  fireEvent.click(screen.getByRole('radio', { name: /Ana/ }))
  fireEvent.click(screen.getByRole('radio', { name: /Carlos/ }))
  expect(onChange).toHaveBeenLastCalledWith(['b'])
  expect((screen.getByRole('radio', { name: /Laura/ })).disabled).toBe(true)
})

it('búsqueda controlada: muestra los items tal cual y avisa el texto', () => {
  const onQueryChange = jest.fn()
  render(<ContactImportList items={ITEMS} selected={[]} onChange={jest.fn()} query='zzz' onQueryChange={onQueryChange} />)
  expect(screen.getByText('Ana Pérez')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Buscar por nombre o número'), { target: { value: 'ana' } })
  expect(onQueryChange).toHaveBeenCalledWith('ana')
})
