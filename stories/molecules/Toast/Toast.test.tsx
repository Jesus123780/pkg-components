import { act, render } from '@testing-library/react'
import React from 'react'

import { Toast } from './index'

describe('Toast — persistent', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers() })

  it('auto-deletes ordinary toasts but keeps a persistent one until it is closed', () => {
    const deleteToast = jest.fn()
    const now = Date.now()
    render(
      <Toast
        autoDelete
        autoDeleteTime={1000}
        deleteToast={deleteToast}
        toastList={[
          { id: 'ordinary', title: 'Guardado', description: 'Listo', createdAt: now, sequence: 1 },
          { id: 'sticky', title: 'Inicio de sesión', description: 'Valeria inició sesión', createdAt: now, sequence: 2, persistent: true }
        ]}
        usePortal={false}
      />
    )

    for (let i = 0; i < 60; i++) act(() => { jest.advanceTimersByTime(1000) })

    const deleted = deleteToast.mock.calls.map(([id]) => id)
    expect(deleted).toContain('ordinary')
    expect(deleted).not.toContain('sticky')
  })
})

describe('Toast — capa', () => {
  it('con un aviso nuevo vuelve a ser el último nodo de <body>, sobre los modales montados después', () => {
    const { rerender } = render(<Toast deleteToast={jest.fn()} toastList={[]} usePortal />)
    const root = document.querySelector('[data-toast-portal]')
    const modal = document.body.appendChild(document.createElement('div'))
    rerender(<Toast deleteToast={jest.fn()} toastList={[{ id: 'a', title: 'Error', description: 'x', createdAt: Date.now(), sequence: 1 }]} usePortal />)
    expect(document.body.lastElementChild).toBe(root)
    modal.remove()
  })
})
