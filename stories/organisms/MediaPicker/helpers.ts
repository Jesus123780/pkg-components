import type { MediaPickerAsset, MediaPickerItem } from './types'

const normalize = (value: string): string =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const firstPhoto = (item: MediaPickerItem): MediaPickerAsset | null =>
  item.assets.find(asset => asset.kind === 'PHOTO') ?? null

export const formatTakenAt = (value: string | null | undefined, locale: string, month: 'short' | 'long' = 'long'): string => {
  // Instagram sends "+0000" offsets, which Safari does not parse.
  const date = new Date(String(value ?? '').replace(/([+-]\d{2})(\d{2})$/, '$1:$2'))
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(locale, { day: 'numeric', month, year: 'numeric' }).format(date)
}

/** Every word must appear in the caption or in the date; accents and case are ignored. */
export const filterMedia = (items: readonly MediaPickerItem[], query: string, locale: string): readonly MediaPickerItem[] => {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return items
  return items.filter(item => {
    const text = normalize(`${item.caption ?? ''} ${formatTakenAt(item.takenAt, locale)}`)
    return words.every(word => text.includes(word))
  })
}

const KIND_LABEL: Record<MediaPickerItem['kind'], string> = { PHOTO: 'Foto', CAROUSEL: 'Carrusel', VIDEO: 'Video' }

export const describeMedia = (item: MediaPickerItem, locale: string): string => {
  const date = formatTakenAt(item.takenAt, locale)
  const caption = (item.caption ?? '').replace(/\s+/g, ' ').trim()
  const count = item.kind === 'CAROUSEL' ? ` de ${item.assets.length} elementos` : ''
  return [
    `${KIND_LABEL[item.kind]}${count}${date !== '' ? ` del ${date}` : ''}`,
    caption.length > 90 ? `${caption.slice(0, 90)}…` : caption
  ].filter(Boolean).join(': ')
}
