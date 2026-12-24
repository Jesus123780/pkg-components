import { fireEvent, render, screen } from '@testing-library/react'

import { ImageGallery, type ImageGalleryItem } from './index'

const images: ImageGalleryItem[] = [
  { id: 'a', src: '/a.webp', isCover: true },
  { id: 'b', src: '/b.webp', isCover: false },
  { id: 'c', src: '/c.webp', isCover: false }
]

const setup = (props: Partial<React.ComponentProps<typeof ImageGallery>> = {}) => {
  const handlers = { onAddFiles: jest.fn(), onRemove: jest.fn(), onSetCover: jest.fn(), onReorder: jest.fn() }
  render(<ImageGallery images={images} limit={4} itemName='Pizza' {...handlers} {...props} />)
  return handlers
}

describe('ImageGallery', () => {
  it('shows the counter, the cover badge and the remaining slots', () => {
    setup()
    expect(screen.getByText('3/4')).toBeTruthy()
    expect(screen.getByText('Portada')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Agregar imágenes a Pizza (quedan 1)' })).toBeTruthy()
  })

  it('offers other sources only while there is room for more images', () => {
    const onSelect = jest.fn()
    const sources = [{ id: 'instagram', label: 'Elegir de Instagram', onSelect }]
    setup({ sources })
    fireEvent.click(screen.getByRole('button', { name: 'Elegir de Instagram' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    setup({ sources, limit: 3 })
    expect(screen.getAllByRole('button', { name: 'Elegir de Instagram' })).toHaveLength(1)
  })

  it('keeps a locked source visible, disabled and explained', () => {
    const onSelect = jest.fn()
    setup({ sources: [{ id: 'instagram', label: 'Elegir de Instagram', lockedReason: 'Se desbloquea con la medalla Primera venta.', onSelect }] })
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Elegir de Instagram' })
    expect(button.disabled).toBe(true)
    expect(document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Se desbloquea con la medalla Primera venta.')
    fireEvent.click(button)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('reorders with the move buttons', () => {
    const { onReorder } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Mover Imagen 1 de Pizza a la derecha' }))
    expect(onReorder).toHaveBeenCalledWith(['b', 'a', 'c'])
  })

  it('sets the cover and removes images', () => {
    const { onSetCover, onRemove } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Usar Imagen 2 de Pizza como portada' }))
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Imagen 3 de Pizza' }))
    expect(onSetCover).toHaveBeenCalledWith('b')
    expect(onRemove).toHaveBeenCalledWith('c')
  })

  it('hides the add tile at the limit and passes selected image files', () => {
    const { onAddFiles } = setup({ limit: 3 })
    expect(screen.queryByRole('button', { name: /Agregar imágenes/ })).toBeNull()

    const input = screen.getByLabelText('Seleccionar imágenes de Pizza') as HTMLInputElement
    const file = new File(['x'], 'x.png', { type: 'image/png' })
    const notImage = new File(['x'], 'x.txt', { type: 'text/plain' })
    fireEvent.change(input, { target: { files: [file, notImage] } })
    expect(onAddFiles).toHaveBeenCalledWith([file])
  })

  it('blocks every action while busy', () => {
    setup({ busy: true })
    expect((screen.getByRole('button', { name: 'Quitar Imagen 1 de Pizza' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('Guardando')
  })
})
