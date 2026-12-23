import { createScanner, type Scanner, type ScannerConfiguration } from '../application/engine'
import type { BarcodeDecoder, Frame } from '../domain/types'
import { createBrowserCamera, createVideoFrameSource } from './camera/browserCamera'
import { createLinearDecoder } from './decoders/linearDecoder'
import { createNativeDecoder } from './decoders/nativeDecoder'
import { createZxingWasmDecoder } from './decoders/zxingWasmDecoder'
import { toLuma } from './image/luma'

export interface BrowserScannerOptions extends ScannerConfiguration {
  /** Extra or replacement decoders. Default: own linear decoder, native detector, zxing-wasm (lazy). */
  decoders?: readonly BarcodeDecoder[]
}

/** Default decoder set, cheapest first. The WASM binary is requested only if it is ever needed. */
export const defaultDecoders = (): BarcodeDecoder[] => [
  createLinearDecoder(),
  createNativeDecoder(),
  createZxingWasmDecoder({ wasmUrl: () => import('./decoders/zxingWasmUrl').then(module => module.localZxingWasmUrl()) })
]

/**
 * Scanner bound to a <video> element: browser camera, video frames and the default decoders.
 * @param video - Element that will show the camera (muted, playsInline, object-fit: cover).
 * @param options - Engine configuration.
 */
export const createBrowserScanner = (video: HTMLVideoElement, options: BrowserScannerOptions = {}): Scanner => {
  const hardware = typeof navigator === 'undefined'
    ? undefined
    : { cores: navigator.hardwareConcurrency, memoryGb: (navigator as Navigator & { deviceMemory?: number }).deviceMemory }
  return createScanner(options, {
    camera: createBrowserCamera(video),
    frames: createVideoFrameSource(video),
    decoders: options.decoders ?? defaultDecoders(),
    hardware
  })
}

/**
 * Decodes an image file locally into a frame for `scanner.scanStill`. Nothing leaves the device
 * and nothing is stored: the bitmap is closed as soon as its pixels are read.
 *
 * @param blob - Image chosen by the user.
 * @param maxSide - Longest side of the working copy (default 1600).
 */
export const frameFromBlob = async (blob: Blob, maxSide = 1600): Promise<Frame> => {
  const bitmap = await createImageBitmap(blob)
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (context === null) { throw new Error('canvas unavailable') }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const rgba = context.getImageData(0, 0, canvas.width, canvas.height)
    return { luma: toLuma(rgba), rgba, drawable: canvas, sequence: 0, capturedAt: Date.now() }
  } finally {
    bitmap.close()
  }
}
