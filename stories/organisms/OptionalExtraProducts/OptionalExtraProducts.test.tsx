import '@testing-library/jest-dom'
import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { OptionalExtraProducts } from './index'

// Los barrels arrastran swiper (ESM) e imágenes; se sustituyen por lo mínimo que usa el organismo.
jest.mock('../../molecules', () => ({
  ChoicesHeader: ({ title }: { title: string }) => <h3>{title}</h3>,
  InputHooks: jest.requireActual('../../molecules/Inputs/InputHooks/InputHooks').InputHooks
}))
jest.mock('../../organisms', () => ({
  AwesomeModal: () => null,
  List: () => null,
  ResisesColumns: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}))
jest.mock('./FormExtra', () => ({ FormExtra: () => null }))

const noop = (): void => {}

const setup = (handleAdd: jest.Mock): void => {
  const data = {
    listIds: ['a', 'b'],
    lists: {
      a: { id: 'a', title: 'Salsas', numberLimit: 4, minLimit: 0, required: 0, value: 'Cebolla', cards: [] },
      b: { id: 'b', title: 'Bebidas', numberLimit: 1, minLimit: 0, required: 0, value: '', cards: [] }
    }
  }
  render(
    <OptionalExtraProducts
      data={data}
      dataListIds={data.listIds}
      editOneExtra={noop}
      editOneItem={noop}
      handleAdd={handleAdd}
      handleAddList={noop}
      handleChangeItems={noop}
      handleCheck={noop}
      handleRemoveList={noop}
      loadingCreateSubDessert={false}
      loadingEditSubOptional={false}
      openModalEditExtra={false}
      removeOneItem={noop}
      selectedExtra={{}}
      selectedItem={{}}
      setCheck={{}}
      setData={noop}
      setOpenModalEditExtra={noop}
      setSelectedExtra={noop}
      setTitle={noop}
      title=''
    />
  )
}

describe('OptionalExtraProducts', () => {
  it('devuelve el foco al campo de la lista después de agregar una opción con el botón', () => {
    const handleAdd = jest.fn()
    setup(handleAdd)
    const input = document.querySelectorAll<HTMLInputElement>('input[name="list_value"]')[0]
    const button = screen.getAllByRole('button', { name: 'Agregar' })[0]
    act(() => { button.focus() })
    fireEvent.click(button)
    expect(handleAdd).toHaveBeenCalledWith({ listId: 'a' })
    expect(input).toHaveFocus()
  })

  it('no mueve el foco si la opción está vacía', () => {
    const handleAdd = jest.fn()
    setup(handleAdd)
    const button = screen.getAllByRole('button', { name: 'Agregar' })[1]
    act(() => { button.focus() })
    fireEvent.click(button)
    expect(handleAdd).not.toHaveBeenCalled()
    expect(button).toHaveFocus()
  })
})
