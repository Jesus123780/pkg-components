import React from 'react'

import styles from './styles.module.css'

/** Minúsculas sin tildes, carácter por carácter (la ñ se conserva como letra propia). */
const foldChar = (char: string): string =>
  char === 'ñ' || char === 'Ñ' ? 'ñ' : char.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * Rangos [inicio, fin) del texto original que coinciden con `query`, sin distinguir mayúsculas ni tildes.
 * El plegado puede cambiar la longitud de un carácter: se mapea cada posición plegada a su carácter original.
 * @param text texto mostrado
 * @param query búsqueda del usuario
 * @returns rangos sobre `text`, ordenados y sin solaparse
 */
export const matchRanges = (text: string, query: string): Array<[number, number]> => {
  const needle = Array.from(query.trim()).map(foldChar).join('')
  if (needle === '' || text === '') return []
  const chars = Array.from(text)
  const owner: number[] = []
  let folded = ''
  let offset = 0
  const starts: number[] = []
  chars.forEach((char, index) => {
    starts.push(offset)
    const piece = foldChar(char)
    folded += piece
    for (let i = 0; i < piece.length; i++) owner.push(index)
    offset += char.length
  })
  const ranges: Array<[number, number]> = []
  let from = folded.indexOf(needle)
  while (from !== -1) {
    const first = owner[from]
    const last = owner[from + needle.length - 1]
    const start = starts[first]
    const end = starts[last] + chars[last].length
    const previous = ranges[ranges.length - 1]
    if (previous !== undefined && start <= previous[1]) previous[1] = Math.max(previous[1], end)
    else ranges.push([start, end])
    from = folded.indexOf(needle, from + needle.length)
  }
  return ranges
}

export interface HighlightMatchProps {
  text: string
  query?: string | null
  className?: string
}

/** Resalta con `<mark>` las coincidencias de la búsqueda dentro de un texto, sin distinguir tildes. */
export const HighlightMatch: React.FC<HighlightMatchProps> = ({ text, query, className }) => {
  const ranges = matchRanges(text, query ?? '')
  if (ranges.length === 0) return <span className={className}>{text}</span>
  const parts: React.ReactNode[] = []
  let cursor = 0
  ranges.forEach(([start, end]) => {
    if (start > cursor) parts.push(text.slice(cursor, start))
    parts.push(<mark key={start} className={styles.mark}>{text.slice(start, end)}</mark>)
    cursor = end
  })
  if (cursor < text.length) parts.push(text.slice(cursor))
  return <span className={className}>{parts}</span>
}
