import { fireEvent, render, type RenderResult, screen, within } from '@testing-library/react'
import React from 'react'

import { filterMedia, formatTakenAt } from './helpers'
import { MediaPicker, type MediaPickerAsset, type MediaPickerItem, type MediaPickerProps } from './index'

const photo = (id: string): MediaPickerAsset => ({ id, kind: 'PHOTO' as const, previewUrl: `https://cdn/${id}.jpg` })
const items: MediaPickerItem[] = [
  { id: 'p', kind: 'PHOTO', caption: 'Café de la mañana', takenAt: '2026-05-03T10:00:00+0000', previewUrl: 'https://cdn/p.jpg', assets: [photo('p')] },
  { id: 'v', kind: 'VIDEO', caption: 'Receta', takenAt: null, previewUrl: null, assets: [{ id: 'v', kind: 'VIDEO', previewUrl: null }] },
  { id: 'c', kind: 'CAROUSEL', caption: 'Postres', takenAt: null, previewUrl: 'https://cdn/c1.jpg', assets: [{ id: 'cv', kind: 'VIDEO', previewUrl: null }, photo('c1'), photo('c2')] }
]

type Handlers = Record<'onSelect' | 'onImport' | 'onCancel' | 'onLoadMore' | 'onPreviewError', jest.Mock>
const setup = (props: Partial<MediaPickerProps> = {}): Handlers & RenderResult => {
  const handlers = { onSelect: jest.fn(), onImport: jest.fn(), onCancel: jest.fn(), onLoadMore: jest.fn(), onPreviewError: jest.fn() }
  const view = render(<MediaPicker items={items} selection={null} sourceName='Instagram' {...handlers} {...props} />)
  return { ...handlers, ...view }
}

describe('MediaPicker', () => {
  it('selects a photo and names it for screen readers', () => {
    const { onSelect } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Foto del 3 de mayo de 2026: Café de la mañana' }))
    expect(onSelect).toHaveBeenCalledWith({ item: items[0], asset: items[0].assets[0] })
  })

  it('never selects a video, and skips the videos of a carousel', () => {
    const { onSelect } = setup()
    const video = screen.getByRole('button', { name: /Video: Receta\. No se puede usar/ })
    expect(video.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(video)
    expect(onSelect).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /Carrusel de 3 elementos/ }))
    expect(onSelect.mock.calls[0][0].asset.id).toBe('c1')
  })

  it('lets choose another photo of the carousel', () => {
    const { onSelect } = setup({ selection: { item: items[2], asset: items[2].assets[1] } })
    const strip = screen.getByRole('list', { name: 'Fotos del carrusel' })
    expect(within(strip).getAllByRole('button')).toHaveLength(2)
    fireEvent.click(within(strip).getByRole('button', { name: 'Foto 2 de 2' }))
    expect(onSelect.mock.calls[0][0].asset.id).toBe('c2')
  })

  it('imports only with a selection and locks while importing', () => {
    const { onImport, rerender } = setup()
    const importButton = (): HTMLElement => screen.getByRole('button', { name: /Usar foto|Importando/ })
    expect((importButton() as HTMLButtonElement).disabled).toBe(true)
    const props = { items, selection: { item: items[0], asset: items[0].assets[0] }, sourceName: 'Instagram', onSelect: jest.fn(), onCancel: jest.fn(), onImport }
    rerender(<MediaPicker {...props} />)
    fireEvent.click(importButton())
    expect(onImport).toHaveBeenCalledTimes(1)
    rerender(<MediaPicker {...props} importing />)
    fireEvent.click(importButton())
    expect(onImport).toHaveBeenCalledTimes(1)
  })

  it('tells that the search only covers what is loaded', () => {
    const { onLoadMore } = setup({ hasMore: true })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'cafe' } })
    expect(screen.getByText('1 de 3 publicaciones cargadas. Hay más sin cargar.')).toBeTruthy()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'hamburguesa' } })
    expect(screen.getByText('Solo se buscó en las 3 publicaciones cargadas.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cargar más y seguir buscando' }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)
  })

  it('keeps the loaded items when the next page fails', () => {
    const { onLoadMore } = setup({ hasMore: true, loadMoreError: 'Sin internet' })
    expect(screen.getByRole('alert').textContent).toBe('Sin internet')
    expect(screen.getByRole('list', { name: 'Publicaciones de Instagram' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)
  })

  it('reports images that do not load', () => {
    const { onPreviewError, container } = setup()
    const image = container.querySelector('img[src="https://cdn/p.jpg"]')
    expect(image).not.toBeNull()
    if (image !== null) fireEvent.error(image)
    expect(onPreviewError).toHaveBeenCalledWith(items[0].assets[0])
  })

  it('shows a message instead of the grid, without import action', () => {
    setup({ children: <p>Conecta tu cuenta</p> })
    expect(screen.getByText('Conecta tu cuenta')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Usar foto' })).toBeNull()
  })
})

describe('helpers', () => {
  it('searches without accents, by words and by month', () => {
    expect(filterMedia(items, 'MANANA cafe', 'es-CO').map(item => item.id)).toEqual(['p'])
    expect(filterMedia(items, 'mayo 2026', 'es-CO').map(item => item.id)).toEqual(['p'])
    expect(filterMedia(items, '  ', 'es-CO')).toBe(items)
  })

  it('ignores invalid dates', () => {
    expect(formatTakenAt('nope', 'es-CO')).toBe('')
    expect(formatTakenAt(null, 'es-CO')).toBe('')
  })
})
