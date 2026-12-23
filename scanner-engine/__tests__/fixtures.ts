/** Test-only: real barcode images rendered by JsBarcode (independent of the decoder under test). */
import JsBarcode from 'jsbarcode'
import sharp from 'sharp'

import type { LumaFrame } from '../domain/types'

export type FixtureFormat = 'EAN13' | 'EAN8' | 'UPC' | 'CODE128' | 'CODE39'

export const barcodePng = async (value: string, format: FixtureFormat, width = 3): Promise<Buffer> => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  JsBarcode(svg, value, { format, width, height: 110, margin: 24, displayValue: false, background: '#ffffff', lineColor: '#000000' })
  const markup = new XMLSerializer().serializeToString(svg).replace(/<svg([^>]*)>/, (_match, attributes: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg"${attributes.replace(/\s*xmlns(:xlink)?="[^"]*"/g, '')}>`)
  return await sharp(Buffer.from(markup)).png().toBuffer()
}

export const toLumaFrame = async (png: Buffer | sharp.Sharp): Promise<LumaFrame> => {
  const image = Buffer.isBuffer(png) ? sharp(png) : png
  const { data, info } = await image.flatten({ background: '#ffffff' }).greyscale().raw().toBuffer({ resolveWithObject: true })
  return { data: new Uint8Array(data.buffer, data.byteOffset, info.width * info.height), width: info.width, height: info.height }
}

/** Deterministic pseudo-random generator (mulberry32). */
export const seeded = (seed: number) => (): number => {
  seed = (seed + 0x6D2B79F5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
