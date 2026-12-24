import React from 'react'
import { type CatalogImagesEntity, useCatalogImagesLoader } from './CatalogImagesContext'

/** Espera (ms) antes de pedir imágenes: recorrer la cuadrícula con el puntero no dispara una petición por tarjeta. */
const HOVER_DELAY_MS = 150

interface HoverGalleryOptions {
  entityType: CatalogImagesEntity
  entityId?: string | number | null
  /** URL de la portada que ya muestra la tarjeta. */
  cover?: string | null
}

export interface HoverGalleryState {
  /** Imágenes a recorrer; vacío hasta la primera activación o si solo tiene la portada. */
  images: string[]
  /** El puntero, el foco o el toque están en la tarjeta: se muestran los controles. */
  active: boolean
  /** Portada actual: si cambia, la galería vuelve a empezar por ella. */
  cover: string
  /** Descarta una imagen que no se pudo cargar. */
  dropImage: (src: string) => void
  /** Van en el elemento cuya cercanía activa la galería (la tarjeta completa). */
  hostProps: Pick<React.DOMAttributes<HTMLElement>, 'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur'>
}

const decode = (src: string): string => {
  try { return decodeURIComponent(src) } catch { return src }
}

/** Portada visible primero y sin repetir: así, activar la galería no cambia la imagen que se está viendo. */
export const orderImages = (images: string[], cover?: string | null): string[] => {
  const unique = images.filter((src, index) => src !== '' && images.indexOf(src) === index)
  const position = typeof cover === 'string' ? unique.findIndex(src => decode(src) === decode(cover)) : -1
  return position <= 0 ? unique : [unique[position], ...unique.filter((_, index) => index !== position)]
}

const isKeyboardFocus = (target: EventTarget): boolean => {
  try { return target instanceof Element && target.matches(':focus-visible') } catch { return false }
}

/**
 * Galería que se activa al acercarse a la tarjeta: pide las imágenes la primera vez y, al salir,
 * conserva la última que se vio. También responde al foco del teclado y al toque.
 */
export const useHoverGallery = ({ entityType, entityId, cover }: HoverGalleryOptions): HoverGalleryState => {
  const loader = useCatalogImagesLoader()
  const id = entityId === null || entityId === undefined ? '' : String(entityId)
  const key = `${entityType}:${id}`
  const [hovered, setHovered] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const [touchedHost, setTouchedHost] = React.useState<Element | null>(null)
  const [loaded, setLoaded] = React.useState<{ key: string, images: string[] } | null>(null)
  const active = hovered || focused || touchedHost !== null

  React.useEffect(() => {
    if (!active || loader === null || id === '') return
    let current = true
    const timer = setTimeout(() => {
      loader(entityType, id)
        .then(images => { if (current) setLoaded({ key, images }) })
        // Sin galería la tarjeta sigue completa: conserva su portada.
        .catch(() => undefined)
    }, HOVER_DELAY_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [active, entityType, id, key, loader])

  // En táctil no hay «salir»: termina al tocar fuera de la tarjeta.
  React.useEffect(() => {
    if (touchedHost === null) return
    const onPointerDown = (event: PointerEvent): void => {
      if (event.target instanceof Node && touchedHost.contains(event.target)) return
      setTouchedHost(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => { document.removeEventListener('pointerdown', onPointerDown) }
  }, [touchedHost])

  const dropImage = React.useCallback((src: string): void => {
    setLoaded(current => current === null
      ? current
      : { ...current, images: current.images.filter(image => image !== src) })
  }, [])

  const images = React.useMemo(() => {
    if (loaded === null || loaded.key !== key) return []
    const ordered = orderImages(loaded.images, cover)
    return ordered.length > 1 ? ordered : []
  }, [cover, key, loaded])

  const hostProps: HoverGalleryState['hostProps'] = {
    onPointerEnter: event => {
      if (event.pointerType === 'touch') setTouchedHost(event.currentTarget)
      else setHovered(true)
    },
    onPointerLeave: event => { if (event.pointerType !== 'touch') setHovered(false) },
    // Solo teclado: el foco que deja un clic no debe retener la galería al salir el puntero.
    onFocus: event => { if (isKeyboardFocus(event.target)) setFocused(true) },
    onBlur: event => {
      if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
      setFocused(false)
    }
  }

  return { images, active, cover: cover ?? '', dropImage, hostProps }
}
