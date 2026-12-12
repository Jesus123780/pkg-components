// Nombre del placeholder que administra el backend.
export const defaultImage = 'placeholder-image.webp'

/**
 * Normaliza el nombre de la imagen para consumir correctamente
 * el endpoint /api/images/[...filename].
 *
 * Ejemplos:
 * producto.png                    -> producto.png
 * /producto.png                   -> producto.png
 * /images/producto.png            -> producto.png
 * images/producto.png             -> producto.png
 * /images/placeholder-image.webp  -> placeholder-image.webp
 */
export const normalizeImageName = (value?: string | null): string => {
  const image = String(value ?? '').trim()

  if (
    image === '' ||
    image === 'null' ||
    image === 'undefined'
  ) {
    return defaultImage
  }

  const normalizedImage = image
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/^(?:images\/)+/i, '')

  return normalizedImage !== '' ? normalizedImage : defaultImage
}
