import Link from 'next/link'
import React from 'react'

import styles from './styles.module.css'

/** Enlace dentro de un mensaje. */
export interface MessageLink {
  /** Parte del mensaje que se convierte en enlace. Si no aparece en él, se agrega al final. */
  text: string
  /** Ruta de la aplicación (`/ventas`) o dirección http(s). Cualquier otra se muestra como texto. */
  href: string
}

export interface LinkedTextProps {
  text: string
  link?: MessageLink | null
  onNavigate?: () => void
}

const isSafeHref = (href: string): boolean => /^\/(?![/\\])/.test(href) || /^https?:\/\//i.test(href)

/** Texto con un enlace en su lugar. Hereda el color y el tamaño del mensaje que lo contiene. */
export const LinkedText: React.FC<LinkedTextProps> = ({ text, link, onNavigate }) => {
  if (link == null || link.text === '' || !isSafeHref(link.href)) return <>{text}</>
  const at = text.indexOf(link.text)
  const before = at === -1 ? `${text} ` : text.slice(0, at)
  const after = at === -1 ? '' : text.slice(at + link.text.length)

  return <>{before}<Link className={styles.link} href={link.href} onClick={onNavigate}>{link.text}</Link>{after}</>
}
