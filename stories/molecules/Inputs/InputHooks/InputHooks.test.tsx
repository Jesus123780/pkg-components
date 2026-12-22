import { fireEvent, render, screen } from '@testing-library/react'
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

describe('InputHooks etiqueta flotante', () => {
  const wrap = (input: HTMLElement): HTMLElement => {
    const box = input.closest<HTMLElement>('[data-floating]')
    if (box === null) throw new Error('Sin contenedor con data-floating')
    return box
  }

  it('usa un <label for> asociado al control', () => {
    render(<InputHooks name='n' onChange={() => {}} title='Nombre' value='' />)
    const input = screen.getByRole('textbox', { name: 'Nombre' })
    const label = screen.getByText('Nombre').closest('label')
    expect(label).toHaveAttribute('for', input.id)
    expect(screen.queryByRole('button', { name: 'Nombre' })).not.toBeInTheDocument()
  })

  it('vacío en reposo, sube con foco y vuelve al perder el foco', () => {
    render(<InputHooks name='n' onChange={() => {}} title='Nombre' value='' />)
    const input = screen.getByRole('textbox')
    expect(wrap(input)).toHaveAttribute('data-floating', 'false')
    fireEvent.focus(input)
    expect(wrap(input)).toHaveAttribute('data-floating', 'true')
    fireEvent.blur(input)
    expect(wrap(input)).toHaveAttribute('data-floating', 'false')
  })

  it('con valor (incluido 0) queda arriba sin foco', () => {
    const { rerender } = render(<InputHooks name='n' onChange={() => {}} title='Cantidad' value='0' />)
    expect(wrap(screen.getByRole('textbox'))).toHaveAttribute('data-floating', 'true')
    rerender(<InputHooks name='n' onChange={() => {}} title='Cantidad' value={0 as unknown as string} />)
    expect(wrap(screen.getByRole('textbox'))).toHaveAttribute('data-floating', 'true')
    rerender(<InputHooks name='n' onChange={() => {}} title='Cantidad' value='' />)
    expect(wrap(screen.getByRole('textbox'))).toHaveAttribute('data-floating', 'false')
  })

  it('el placeholder no fuerza la etiqueta arriba (se oculta en reposo por CSS)', () => {
    render(<InputHooks name='n' onChange={() => {}} placeholder='Ej. Café' title='Nombre' value='' />)
    const input = screen.getByRole('textbox')
    expect(wrap(input)).toHaveAttribute('data-floating', 'false')
    expect(wrap(input)).toHaveAttribute('data-has-label', 'true')
  })
})

describe('InputHooks mensaje en densidad default', () => {
  const box = (): HTMLElement => {
    const el = screen.getByRole('textbox').closest<HTMLElement>('[data-density]')
    if (el === null) throw new Error('Sin contenedor con data-density')
    return el
  }

  it('sin mensaje no reserva alto ni cambia el margen del consumidor', () => {
    render(<InputHooks name='doc' onChange={() => {}} marginBottom='0' value='' />)
    expect(box()).toHaveAttribute('data-message', 'false')
    expect(box().style.marginBottom).toBe('0px')
  })

  it('con error reserva el alto del mensaje sobre el margen del consumidor', () => {
    render(<InputHooks name='doc' onChange={() => {}} marginBottom='0' errorMessage='Escribe el número' value='' />)
    expect(box()).toHaveAttribute('data-message', 'true')
    expect(box().style.marginBottom).toBe('calc(0px + 1.125rem)')
  })

  it('con ayuda y sin margen del consumidor reserva sobre el margen de la clase', () => {
    render(<InputHooks name='doc' onChange={() => {}} info='Ayuda' value='' />)
    expect(box().style.marginBottom).toBe('calc(1.75rem)') // jsdom simplifica calc(0.625rem + 1.125rem)
  })

  it.each(['none', 'auto', 'unset'])('con marginBottom=%s reserva sobre el margen de la clase (calc válido)', (margin) => {
    render(<InputHooks name='doc' onChange={() => {}} marginBottom={margin} errorMessage='Escribe el número' value='' />)
    expect(box().style.marginBottom).toBe('calc(1.75rem)')
  })

  it('respeta longitudes y var() del consumidor', () => {
    render(<InputHooks name='doc' onChange={() => {}} marginBottom='var(--spacing-md)' errorMessage='Escribe el número' value='' />)
    expect(box().style.marginBottom).toBe('calc(var(--spacing-md) + 1.125rem)')
  })

  it('en densidad compacta no reserva: el mensaje va en flujo', () => {
    render(<InputHooks name='doc' onChange={() => {}} density='compact' errorMessage='Escribe el número' value='' />)
    expect(box()).toHaveAttribute('data-message', 'false')
    expect(box().style.marginBottom).toBe('')
  })
})

describe('InputHooks mensaje sin id del consumidor', () => {
  it('enlaza el mensaje de error con aria-describedby usando el id generado', () => {
    render(<InputHooks name='doc' onChange={() => {}} errorMessage='Escribe el número' value='' />)
    const input = screen.getByRole('textbox')
    const describedBy = input.getAttribute('aria-describedby')
    expect(describedBy).toBe(`${input.id}-message`)
    expect(document.getElementById(String(describedBy))).toHaveTextContent('Escribe el número')
  })
})

describe('InputHooks aria-describedby del consumidor', () => {
  it('combina el id del consumidor con el del mensaje', () => {
    render(<><span id='hint'>Identificador único</span><InputHooks aria-describedby='hint' id='code' info='Ayuda' name='code' onChange={() => {}} title='Código' value='' /></>)
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'hint code-message')
  })

  it('sin mensaje conserva solo el id del consumidor', () => {
    render(<><span id='hint'>Identificador único</span><InputHooks aria-describedby='hint' id='code' name='code' onChange={() => {}} title='Código' value='' /></>)
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'hint')
  })

  it('sin id del consumidor ni mensaje no emite el atributo', () => {
    render(<InputHooks id='code' name='code' onChange={() => {}} title='Código' value='' />)
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby')
  })
})
