import type { BarcodeDecoder, BarcodeFormat, DecodeEffort, Detection, Frame } from '../../domain/types'

/** Engine format → zxing-cpp format name. */
const NAMES: Partial<Record<BarcodeFormat, string>> = {
  ean_13: 'EAN-13',
  ean_8: 'EAN-8',
  upc_a: 'UPC-A',
  upc_e: 'UPC-E',
  code_128: 'Code128',
  qr_code: 'QRCode',
  code_39: 'Code39',
  code_93: 'Code93',
  itf: 'ITF',
  codabar: 'Codabar',
  databar: 'DataBar',
  data_matrix: 'DataMatrix',
  pdf417: 'PDF417',
  aztec: 'Aztec'
}
const FORMATS = Object.keys(NAMES) as BarcodeFormat[]

interface ZxingPoint { x: number, y: number }
interface ZxingResult {
  isValid: boolean
  text: string
  format: string
  position?: { topLeft: ZxingPoint, topRight: ZxingPoint, bottomLeft: ZxingPoint, bottomRight: ZxingPoint }
}
/** The slice of `zxing-wasm/reader` this decoder uses. */
export interface ZxingReaderModule {
  prepareZXingModule: (options: { overrides: { locateFile: (path: string, prefix: string) => string }, fireImmediately?: boolean }) => unknown
  readBarcodes: (image: unknown, options: Record<string, unknown>) => Promise<ZxingResult[]>
}

export interface ZxingWasmOptions {
  /** Loads the reader module. The default is a dynamic import, so nothing ships until first use. */
  load?: () => Promise<ZxingReaderModule>
  /**
   * URL of `zxing_reader.wasm` served by THIS application. Mandatory in practice: without an
   * override the library fetches its binary from a public CDN, which a local POS must not do.
   */
  wasmUrl: () => string | Promise<string>
}

/**
 * zxing-cpp compiled to WebAssembly (Apache-2.0, via the MIT `zxing-wasm` package). It is the
 * heavy decoder: used for the formats the lighter ones cannot read (QR and the secondary
 * symbologies when the platform has no native detector) and never loaded otherwise.
 *
 * @param options - Module loader and local WASM location.
 */
export const createZxingWasmDecoder = (options: ZxingWasmOptions): BarcodeDecoder => {
  let ready: Promise<ZxingReaderModule> | null = null
  let failed = false

  const prepare = (): Promise<ZxingReaderModule> => {
    if (ready === null) {
      const load = options.load ?? (() => import('zxing-wasm/reader') as unknown as Promise<ZxingReaderModule>)
      ready = Promise.all([load(), Promise.resolve(options.wasmUrl())]).then(([reader, url]) => {
        reader.prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.slice(-5) === '.wasm' ? url : prefix + path) } })
        return reader
      })
      ready.catch(() => { failed = true })
    }
    return ready
  }

  return {
    id: 'zxing-wasm',
    cost: 'high',
    supportedFormats: () => Promise.resolve(failed ? [] : FORMATS),
    decode: async (frame: Frame, formats: readonly BarcodeFormat[], effort: DecodeEffort): Promise<Detection[]> => {
      if (failed || frame.rgba === undefined) { return [] }
      const names: string[] = []
      for (let i = 0; i < formats.length; i++) {
        const name = NAMES[formats[i]]
        if (name !== undefined) { names.push(name) }
      }
      if (names.length === 0) { return [] }
      let reader: ZxingReaderModule
      try {
        reader = await prepare()
      } catch {
        return []
      }
      const results = await reader.readBarcodes(frame.rgba, {
        formats: names,
        maxNumberOfSymbols: 4,
        tryHarder: effort >= 1,
        tryRotate: effort >= 1,
        tryDownscale: effort >= 1,
        tryInvert: effort >= 2
      })
      const { width, height } = frame.luma
      const detections: Detection[] = []
      for (let i = 0; i < results.length; i++) {
        const result = results[i]
        if (!result.isValid || typeof result.text !== 'string' || result.text === '') { continue }
        let format: BarcodeFormat | undefined
        for (let f = 0; f < FORMATS.length; f++) { if (NAMES[FORMATS[f]] === result.format) { format = FORMATS[f] } }
        if (format === undefined || !formats.includes(format)) { continue }
        const position = result.position
        let box
        if (position !== undefined) {
          const xs = [position.topLeft.x, position.topRight.x, position.bottomLeft.x, position.bottomRight.x]
          const ys = [position.topLeft.y, position.topRight.y, position.bottomLeft.y, position.bottomRight.y]
          const minX = Math.min.apply(null, xs); const minY = Math.min.apply(null, ys)
          box = {
            x: minX / width,
            y: minY / height,
            width: (Math.max.apply(null, xs) - minX) / width,
            height: (Math.max.apply(null, ys) - minY) / height
          }
        }
        detections.push({ text: result.text, format, decoder: 'zxing-wasm', box })
      }
      return detections
    }
  }
}
