import type { BarcodeDecoder, BarcodeFormat, Detection, Frame } from '../../domain/types'

interface NativeBarcode { rawValue: string, format: string, boundingBox?: { x: number, y: number, width: number, height: number } }
interface NativeDetector { detect: (source: unknown) => Promise<NativeBarcode[]> }
interface NativeDetectorConstructor {
  new (options?: { formats: string[] }): NativeDetector
  getSupportedFormats: () => Promise<string[]>
}

const FORMATS: readonly BarcodeFormat[] = [
  'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code', 'code_39', 'code_93', 'itf', 'codabar',
  'data_matrix', 'pdf417', 'aztec'
]

const constructorOf = (scope: unknown): NativeDetectorConstructor | null => {
  const candidate = (scope as { BarcodeDetector?: NativeDetectorConstructor } | undefined)?.BarcodeDetector
  return typeof candidate === 'function' && typeof candidate.getSupportedFormats === 'function' ? candidate : null
}

/**
 * Platform Barcode Detection API (0 KB of our own). Present on Chrome for Android and on
 * some desktops; absent on Firefox, most Safari builds and Chrome for Windows/Linux, so it
 * is always treated as optional: any failure marks it unavailable and the engine carries on
 * with the other decoders. Its names match this engine's format names one to one.
 *
 * @param scope - Global object to read `BarcodeDetector` from (injectable for tests).
 */
export const createNativeDecoder = (scope: unknown = typeof globalThis === 'undefined' ? undefined : globalThis): BarcodeDecoder => {
  let supported: Promise<readonly BarcodeFormat[]> | null = null
  let detector: NativeDetector | null = null
  let detectorKey = ''
  let broken = false

  const supportedFormats = (): Promise<readonly BarcodeFormat[]> => {
    if (supported === null) {
      const Detector = constructorOf(scope)
      supported = Detector === null
        ? Promise.resolve([])
        : Detector.getSupportedFormats()
          .then(names => FORMATS.filter(format => names.includes(format)))
          .catch(() => [])
    }
    return supported
  }

  return {
    id: 'native',
    cost: 'low',
    supportedFormats,
    decode: async (frame: Frame, formats: readonly BarcodeFormat[]): Promise<Detection[]> => {
      const Detector = constructorOf(scope)
      if (broken || Detector === null || frame.drawable === undefined) { return [] }
      const available = await supportedFormats()
      const wanted = formats.filter(format => available.includes(format))
      if (wanted.length === 0) { return [] }
      try {
        const key = wanted.join(',')
        if (detector === null || key !== detectorKey) {
          detector = new Detector({ formats: wanted })
          detectorKey = key
        }
        const found = await detector.detect(frame.drawable)
        const width = frame.luma.width
        const height = frame.luma.height
        const detections: Detection[] = []
        for (let i = 0; i < found.length; i++) {
          const item = found[i]
          const format = item.format as BarcodeFormat
          if (typeof item.rawValue !== 'string' || item.rawValue === '' || !wanted.includes(format)) { continue }
          const box = item.boundingBox
          detections.push({
            text: item.rawValue,
            format,
            decoder: 'native',
            box: box === undefined ? undefined : { x: box.x / width, y: box.y / height, width: box.width / width, height: box.height / height }
          })
        }
        return detections
      } catch {
        // E.g. the platform service is missing or its model could not be fetched offline.
        broken = true
        supported = Promise.resolve([])
        return []
      }
    }
  }
}
