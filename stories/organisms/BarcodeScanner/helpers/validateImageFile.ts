/** Tipos de imagen aceptados por el lector. */
export const ACCEPTED_IMAGE_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

/** Tamaño máximo de imagen (bytes). Configurable y coherente con el proyecto. */
export const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024 // 8 MB

/**
 * Valida el archivo ANTES de intentar decodificar:
 * - tipo MIME permitido (no confía solo en la extensión),
 * - tamaño dentro del límite,
 * - no vacío.
 * Verifica además la "magic number" del contenido para no fiarse del MIME
 * informado por el navegador.
 */
export const validateImageFile = async (
  file: File
): Promise<{ valid: boolean, message: string }> => {
  if ((file as File | null | undefined) == null) {
    return { valid: false, message: 'No se seleccionó ninguna imagen.' }
  }
  if (file.size === 0) {
    return { valid: false, message: 'La imagen está vacía.' }
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const mb = (MAX_IMAGE_SIZE_BYTES / (1024 * 1024)).toFixed(0)
    return { valid: false, message: `La imagen supera el tamaño máximo de ${mb} MB.` }
  }
  if (!ACCEPTED_IMAGE_MIME.includes(file.type)) {
    return { valid: false, message: 'Formato no soportado. Usa JPG, PNG o WebP.' }
  }

  // Verificación por "magic number": no confiar solo en file.type.
  try {
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
    const isJpg = header[0] === 0xff && header[1] === 0xd8
    const isPng =
      header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47
    const isWebp =
      header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
      header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50
    if (!isJpg && !isPng && !isWebp) {
      return { valid: false, message: 'El contenido del archivo no es una imagen válida.' }
    }
  } catch {
    // Si no se puede leer la cabecera, dejamos pasar: la decodificación fallará de forma controlada.
  }

  return { valid: true, message: '' }
}
