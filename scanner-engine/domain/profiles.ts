import type { BarcodeFormat, DuplicateMode, RegionOfInterest } from './types'

export type ScanProfileName =
  | 'RETAIL' | 'PRODUCTS' | 'INVENTORY' | 'PURCHASES' | 'QR_ONLY' | 'BARCODE_ONLY' | 'AUTOMATIC' | 'CUSTOM'

export interface ScanProfile {
  formats: readonly BarcodeFormat[]
  duplicates: DuplicateMode
  /** Region the engine processes first; the UI must draw this same rectangle. */
  roi: RegionOfInterest
}

const WIDE: RegionOfInterest = { x: 0.08, y: 0.3, width: 0.84, height: 0.4 }
const SQUARE: RegionOfInterest = { x: 0.15, y: 0.15, width: 0.7, height: 0.7 }

const RETAIL: readonly BarcodeFormat[] = ['ean_13', 'ean_8', 'upc_a', 'code_128']
const LINEAR: readonly BarcodeFormat[] = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf']

/**
 * Reusable recognition presets. Fewer formats = fewer decoders loaded and fewer chances of a
 * partial scan line being read as a shorter symbology, so each preset enables only what its
 * flow needs. UPC-E is opt-in: it is rare in this market and is the symbology most often
 * "found" inside a partially scanned EAN-13.
 */
export const SCAN_PROFILES: Record<Exclude<ScanProfileName, 'CUSTOM'>, ScanProfile> = {
  RETAIL: { formats: RETAIL, duplicates: 'CONTINUOUS', roi: WIDE },
  PRODUCTS: { formats: RETAIL, duplicates: 'SINGLE', roi: WIDE },
  INVENTORY: { formats: [...RETAIL, 'itf'], duplicates: 'INVENTORY_COUNT', roi: WIDE },
  PURCHASES: { formats: [...RETAIL, 'itf'], duplicates: 'CONTINUOUS', roi: WIDE },
  QR_ONLY: { formats: ['qr_code'], duplicates: 'SINGLE', roi: SQUARE },
  BARCODE_ONLY: { formats: LINEAR, duplicates: 'CONTINUOUS', roi: WIDE },
  AUTOMATIC: { formats: [...RETAIL, 'qr_code'], duplicates: 'CONTINUOUS', roi: SQUARE }
}
