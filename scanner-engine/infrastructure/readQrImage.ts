import { createScanner } from '../application/engine'
import type { Frame } from '../domain/types'
import { defaultDecoders, frameFromBlob } from './browser'

export type QrImageResult = { status: 'read', value: string } | { status: 'ambiguous' | 'none' }

/**
 * Exact text of the only QR in an image. It is read on this device: the picture never leaves it.
 *
 * @param file - Image chosen by the user.
 * @param toFrame - How the image becomes pixels (tests replace it).
 * @param decoders - Decoders to try, cheapest first.
 */
export const readQrImage = async (file: Blob, toFrame: (blob: Blob) => Promise<Frame> = frameFromBlob, decoders = defaultDecoders()): Promise<QrImageResult> => {
  const scanner = createScanner({ formats: ['qr_code'] }, {
    // A still image needs neither camera nor a stream of frames.
    frames: { onFrame: () => () => undefined, grab: () => null },
    decoders
  })
  try {
    const result = await scanner.scanStill(await toFrame(file))

    return result.status === 'confirmed' ? { status: 'read', value: result.reading.value } : { status: result.status }
  } finally { await scanner.destroy() }
}
