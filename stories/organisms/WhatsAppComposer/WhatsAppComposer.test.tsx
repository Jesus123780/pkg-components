import { fireEvent, render, screen } from '@testing-library/react'
import React, { useState } from 'react'

import { WhatsAppComposer, type WhatsAppComposerProps } from './index'
import { applyWhatsAppFormat, insertAtSelection, parseWhatsAppInline } from './whatsappFormat'

describe('applyWhatsAppFormat', () => {
  it('envuelve la selección y la conserva dentro de las marcas', () => {
    expect(applyWhatsAppFormat({ value: 'hola mundo', start: 5, end: 10 }, 'bold')).toEqual({ value: 'hola *mundo*', start: 6, end: 11 })
    expect(applyWhatsAppFormat({ value: 'x', start: 0, end: 1 }, 'monospace').value).toBe('```x```')
    expect(applyWhatsAppFormat({ value: 'x', start: 0, end: 1 }, 'code').value).toBe('`x`')
  })

  it('deja fuera los espacios seleccionados (WhatsApp no aplica formato junto a un espacio)', () => {
    expect(applyWhatsAppFormat({ value: 'hola mundo ', start: 4, end: 11 }, 'italic').value).toBe('hola _mundo_ ')
  })

  it('si ya tiene el formato, lo quita', () => {
    expect(applyWhatsAppFormat({ value: 'hola *mundo*', start: 6, end: 11 }, 'bold')).toEqual({ value: 'hola mundo', start: 5, end: 10 })
  })

  it('sin selección inserta las marcas con el cursor dentro', () => {
    expect(applyWhatsAppFormat({ value: 'ab', start: 1, end: 1 }, 'strike')).toEqual({ value: 'a~~b', start: 2, end: 2 })
  })

  it('formatos de línea: aplica a cada línea seleccionada y alterna', () => {
    const listed = applyWhatsAppFormat({ value: 'uno\ndos\ntres', start: 0, end: 7 }, 'numbered')
    expect(listed.value).toBe('1. uno\n2. dos\ntres')
    expect(applyWhatsAppFormat({ value: listed.value, start: 0, end: 13 }, 'numbered').value).toBe('uno\ndos\ntres')
    expect(applyWhatsAppFormat({ value: 'a\nb', start: 2, end: 2 }, 'quote').value).toBe('a\n> b')
    expect(applyWhatsAppFormat({ value: 'item', start: 0, end: 0 }, 'bulleted').value).toBe('- item')
  })

  it('insertAtSelection reemplaza la selección y deja el cursor después', () => {
    expect(insertAtSelection({ value: 'hola X', start: 5, end: 6 }, '👋')).toEqual({ value: 'hola 👋', start: 7, end: 7 })
  })
})

describe('parseWhatsAppInline', () => {
  it('reconoce formatos anidados y monoespaciado', () => {
    expect(parseWhatsAppInline('*hola _tú_* ```x*y```')).toEqual([
      { type: 'bold', children: [{ type: 'text', text: 'hola ' }, { type: 'italic', children: [{ type: 'text', text: 'tú' }] }] },
      { type: 'text', text: ' ' },
      { type: 'monospace', children: [{ type: 'text', text: 'x*y' }] }
    ])
  })

  it('no aplica formato dentro de palabras ni con espacios junto a las marcas', () => {
    expect(parseWhatsAppInline('2*3*4')).toEqual([{ type: 'text', text: '2*3*4' }])
    expect(parseWhatsAppInline('* hola *')).toEqual([{ type: 'text', text: '* hola *' }])
    expect(parseWhatsAppInline('snake_case_name')).toEqual([{ type: 'text', text: 'snake_case_name' }])
  })
})

const Harness = (props: Partial<WhatsAppComposerProps> & { initial?: string, onImage?: (file: File | null) => void }): React.ReactElement => {
  const [value, setValue] = useState(props.initial ?? '')
  const [image, setImage] = useState<File | null>(null)
  return (
    <WhatsAppComposer
      id='msg'
      maxLength={props.maxLength ?? 4096}
      value={value}
      onChange={setValue}
      image={image}
      onImageChange={file => { setImage(file); props.onImage?.(file) }}
      validateImage={props.validateImage}
      imageHint='JPG, PNG o WebP · máx. 5 MB'
    />
  )
}

describe('WhatsAppComposer', () => {
  beforeAll(() => {
    URL.createObjectURL = jest.fn(() => 'blob:preview')
    URL.revokeObjectURL = jest.fn()
  })

  it('aplica negrita a la selección desde la barra', () => {
    render(<Harness initial='hola mundo' />)
    const textarea = screen.getByLabelText<HTMLTextAreaElement>(/Mensaje/)
    textarea.setSelectionRange(5, 10)
    fireEvent.click(screen.getByRole('button', { name: 'Negrita (*texto*)' }))
    expect(textarea.value).toBe('hola *mundo*')
    expect([textarea.selectionStart, textarea.selectionEnd]).toEqual([6, 11])
  })

  it('inserta un emoji en el cursor', () => {
    render(<Harness initial='hola ' />)
    const textarea = screen.getByLabelText<HTMLTextAreaElement>(/Mensaje/)
    textarea.setSelectionRange(5, 5)
    fireEvent.click(screen.getByRole('button', { name: 'Insertar emoji' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Gestos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Insertar 👋' }))
    expect(textarea.value).toBe('hola 👋')
  })

  it('cierra el selector de emojis con Escape', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Insertar emoji' }))
    expect(screen.getByRole('dialog', { name: 'Emojis' })).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Emojis' })).toBeNull()
  })

  it('adjunta una imagen válida, la muestra y permite quitarla', () => {
    const onImage = jest.fn()
    render(<Harness onImage={onImage} validateImage={() => null} />)
    const file = new File(['x'], 'promo.png', { type: 'image/png' })
    fireEvent.change(screen.getByTestId('msg-file'), { target: { files: [file] } })
    expect(onImage).toHaveBeenLastCalledWith(file)
    expect(screen.getByAltText('Imagen adjunta: promo.png')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Quitar imagen' }))
    expect(onImage).toHaveBeenLastCalledWith(null)
    expect(screen.queryByAltText('Imagen adjunta: promo.png')).toBeNull()
  })

  it('rechaza una imagen inválida con un mensaje y no la adjunta', () => {
    const onImage = jest.fn()
    render(<Harness onImage={onImage} validateImage={() => 'La imagen supera 5 MB.'} />)
    fireEvent.change(screen.getByTestId('msg-file'), { target: { files: [new File(['x'], 'big.png', { type: 'image/png' })] } })
    expect(onImage).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe('La imagen supera 5 MB.')
  })

  it('marca el exceso de caracteres sin recortar el texto', () => {
    render(<Harness initial='abcdef' maxLength={5} />)
    const textarea = screen.getByLabelText<HTMLTextAreaElement>(/Mensaje/)
    expect(textarea.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('6/5 · supera el máximo')).toBeTruthy()
  })

  it('la vista previa muestra el formato sin interpretar HTML del texto', () => {
    render(<Harness initial={'*Promo* <img src=x onerror=alert(1)>\n> cita'} />)
    fireEvent.click(screen.getByRole('button', { name: 'Vista previa' }))
    const preview = screen.getByTestId('whatsapp-preview')
    expect(preview.querySelector('strong')?.textContent).toBe('Promo')
    expect(preview.querySelector('img')).toBeNull()
    expect(preview.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(preview.querySelector('blockquote')?.textContent).toBe('cita')
  })
})
