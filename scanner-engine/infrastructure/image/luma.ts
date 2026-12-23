import type { LumaFrame, RgbaFrame } from '../../domain/types'

/**
 * RGBA → luminance (BT.601 integer weights), writing into a reusable buffer.
 * @param rgba - Canvas pixels.
 * @param target - Buffer to reuse when it is large enough.
 */
export function toLuma (rgba: RgbaFrame, target?: Uint8Array): LumaFrame {
  const size = rgba.width * rgba.height
  const data = target !== undefined && target.length >= size ? target : new Uint8Array(size)
  const source = rgba.data
  for (let i = 0, j = 0; i < size; i++, j += 4) {
    data[i] = (source[j] * 77 + source[j + 1] * 150 + source[j + 2] * 29) >> 8
  }
  return { data, width: rgba.width, height: rgba.height }
}

export interface FrameQuality {
  /** Mean luminance 0–255. */
  brightness: number
  /** Spread between the 5th and 95th percentile. */
  contrast: number
  /** Variance of a Laplacian over a sparse grid: low = defocus or motion blur. */
  sharpness: number
  /** Share of saturated pixels (glare / over-exposure). */
  saturated: number
}

export const SIGNATURE_COLUMNS = 8
export const SIGNATURE_ROWS = 6

/**
 * Coarse layout of a region (block means on an 8×6 grid). Blur barely changes it, while a
 * product leaving the view changes it a lot: that is what tells "the code is momentarily
 * unreadable" from "the code is gone".
 *
 * @param luma - Luminance plane.
 * @param region - Part of the plane to describe, as fractions.
 * @param target - Buffer of 48 cells to reuse.
 */
export function sceneSignature (
  luma: LumaFrame,
  region: { x: number, y: number, width: number, height: number },
  target: Uint8Array = new Uint8Array(SIGNATURE_COLUMNS * SIGNATURE_ROWS)
): Uint8Array {
  const { data, width, height } = luma
  const left = region.x * width
  const top = region.y * height
  const cellWidth = region.width * width / SIGNATURE_COLUMNS
  const cellHeight = region.height * height / SIGNATURE_ROWS
  for (let row = 0; row < SIGNATURE_ROWS; row++) {
    for (let column = 0; column < SIGNATURE_COLUMNS; column++) {
      let sum = 0
      let count = 0
      // 4×4 samples per cell are enough for a mean.
      for (let j = 0; j < 4; j++) {
        const y = Math.min(height - 1, Math.floor(top + (row + (j + 0.5) / 4) * cellHeight))
        for (let i = 0; i < 4; i++) {
          const x = Math.min(width - 1, Math.floor(left + (column + (i + 0.5) / 4) * cellWidth))
          sum += data[y * width + x]
          count++
        }
      }
      target[row * SIGNATURE_COLUMNS + column] = sum / count
    }
  }
  return target
}

/** Mean absolute difference between two signatures (0–255). */
export function signatureDistance (a: Uint8Array, b: Uint8Array): number {
  let sum = 0
  for (let i = 0; i < a.length; i++) { sum += Math.abs(a[i] - b[i]) }
  return sum / a.length
}

const histogram = new Uint32Array(256)

/**
 * Cheap quality metrics on a sparse grid (about 1/16 of the pixels). They only drive user
 * hints and the "is this frame proof of absence" decision; they never alter a decoded value.
 * @param luma - Luminance plane.
 */
export function measureQuality (luma: LumaFrame): FrameQuality {
  const { data, width, height } = luma
  histogram.fill(0)
  let sum = 0
  let count = 0
  let laplacianSum = 0
  let laplacianSquares = 0
  let saturated = 0
  for (let y = 2; y < height - 2; y += 4) {
    const row = y * width
    for (let x = 2; x < width - 2; x += 4) {
      const index = row + x
      const value = data[index]
      histogram[value]++
      sum += value
      count++
      if (value >= 250) { saturated++ }
      const laplacian = data[index - 1] + data[index + 1] + data[index - width] + data[index + width] - 4 * value
      laplacianSum += laplacian
      laplacianSquares += laplacian * laplacian
    }
  }
  if (count === 0) { return { brightness: 0, contrast: 0, sharpness: 0, saturated: 0 } }
  let low = 0
  let high = 255
  let accumulated = 0
  for (let v = 0; v < 256; v++) { accumulated += histogram[v]; if (accumulated >= count * 0.05) { low = v; break } }
  accumulated = 0
  for (let v = 255; v >= 0; v--) { accumulated += histogram[v]; if (accumulated >= count * 0.05) { high = v; break } }
  const mean = laplacianSum / count
  return {
    brightness: sum / count,
    contrast: high - low,
    sharpness: laplacianSquares / count - mean * mean,
    saturated: saturated / count
  }
}
