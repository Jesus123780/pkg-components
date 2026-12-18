import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { InputHooks } from './InputHooks'

it('prioriza el nombre accesible específico sobre el título compartido', () => {
  render(<InputHooks name='price' title='Precio unitario' aria-label='Precio de Arroz' value='' />)
  expect(screen.getByRole('textbox', { name: 'Precio de Arroz' })).toBeVisible()
})

describe('InputHooks errorMessage', () => {
  it('muestra el error controlado y lo enlaza al campo', () => {
    render(<InputHooks id='doc' name='doc' onChange={() => {}} title='Documento' errorMessage='Escribe el número' value='' />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'doc-message')
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe el número')
  })

  it('con errorMessage vacío no hay error aunque la validación interna fallaría', () => {
    render(<InputHooks id='doc' name='doc' onChange={() => {}} required title='Documento*' errorMessage='' error value='' />)
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sin errorMessage conserva el comportamiento anterior', () => {
    render(<InputHooks id='doc' info='Ayuda' name='doc' onChange={() => {}} title='Documento' value='' />)
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'doc-message')
    expect(screen.getByText('Ayuda')).toBeInTheDocument()
  })
})

describe('InputHooks nombre accesible', () => {
  it('el título visible nombra al control', () => {
    render(<InputHooks id='mail' name='mail' onChange={() => {}} title='Correo' value='' />)
    expect(screen.getByRole('textbox', { name: 'Correo' })).toHaveAttribute('id', 'mail')
  })
})
