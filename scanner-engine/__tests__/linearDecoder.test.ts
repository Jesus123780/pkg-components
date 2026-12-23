/* eslint-disable @typescript-eslint/explicit-function-return-type -- test helpers */
import sharp from 'sharp'

import type { BarcodeFormat } from '../domain/types'
import { gs1CheckDigit } from '../domain/validation'
import { CODE128_PATTERNS, decodeLinear } from '../infrastructure/decoders/linearDecoder'
import { barcodePng, seeded, toLumaFrame } from './fixtures'

const ALL: BarcodeFormat[] = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39']
const texts = (found: Array<{ text: string, format: string }>): string[] => found.map(item => `${item.format}:${item.text}`)

describe('own linear decoder', () => {
  it('has a well-formed Code 128 table', () => {
    expect(CODE128_PATTERNS).toHaveLength(106)
    for (const pattern of CODE128_PATTERNS) { expect(pattern.reduce((sum, width) => sum + width, 0)).toBe(11) }
    expect(new Set(CODE128_PATTERNS.map(pattern => pattern.join(''))).size).toBe(106)
  })

  it('reads each retail symbology as a string, keeping leading zeros', async () => {
    expect(texts(decodeLinear(await toLumaFrame(await barcodePng('7707382603685', 'EAN13')), ALL))).toEqual(['ean_13:7707382603685'])
    expect(texts(decodeLinear(await toLumaFrame(await barcodePng('00123457', 'EAN8')), ALL))).toEqual(['ean_8:00123457'])
    expect(texts(decodeLinear(await toLumaFrame(await barcodePng('012345678905', 'UPC')), ALL))).toEqual(['upc_a:012345678905'])
    expect(texts(decodeLinear(await toLumaFrame(await barcodePng('PRD-00042/a', 'CODE128')), ALL))).toEqual(['code_128:PRD-00042/a'])
    expect(texts(decodeLinear(await toLumaFrame(await barcodePng('0001234567', 'CODE128')), ALL))).toEqual(['code_128:0001234567'])
  })

  it('reads the whole Code 39 alphabet', async () => {
    for (const value of ['0123456789', 'ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', 'A-1.B 2$C/3+D%4']) {
      expect(texts(decodeLinear(await toLumaFrame(await barcodePng(value, 'CODE39', 2)), ['code_39']))).toEqual([`code_39:${value}`])
    }
  })

  it('reports a UPC-A as EAN-13 with its leading zero when only EAN-13 is enabled', async () => {
    const frame = await toLumaFrame(await barcodePng('012345678905', 'UPC'))
    expect(texts(decodeLinear(frame, ['ean_13']))).toEqual(['ean_13:0012345678905'])
  })

  it('does not attempt disabled formats', async () => {
    const frame = await toLumaFrame(await barcodePng('7707382603685', 'EAN13'))
    expect(decodeLinear(frame, ['code_128'])).toEqual([])
    expect(decodeLinear(frame, ['qr_code'])).toEqual([])
  })

  it('reads rotated, upside-down, dark and inverted codes with the effort each needs', async () => {
    const png = await barcodePng('7707382603685', 'EAN13')
    const rotated = async (degrees: number) => await toLumaFrame(await sharp(png).rotate(degrees, { background: '#ffffff' }).png().toBuffer())
    expect(texts(decodeLinear(await rotated(180), ALL, 0))).toEqual(['ean_13:7707382603685'])
    expect(decodeLinear(await rotated(90), ALL, 0)).toEqual([])
    expect(texts(decodeLinear(await rotated(90), ALL, 1))).toEqual(['ean_13:7707382603685'])
    expect(texts(decodeLinear(await rotated(33), ALL, 1))).toEqual(['ean_13:7707382603685'])
    expect(texts(decodeLinear(await rotated(45), ALL, 2))).toEqual(['ean_13:7707382603685'])
    const dark = await toLumaFrame(await sharp(png).modulate({ brightness: 0.3 }).png().toBuffer())
    expect(texts(decodeLinear(dark, ALL, 0))).toEqual(['ean_13:7707382603685'])
    const inverted = await toLumaFrame(await sharp(png).negate({ alpha: false }).png().toBuffer())
    expect(decodeLinear(inverted, ALL, 0)).toEqual([])
    expect(texts(decodeLinear(inverted, ALL, 2))).toEqual(['ean_13:7707382603685'])
  })

  it('reads under a strong illumination gradient', async () => {
    const frame = await toLumaFrame(await barcodePng('7707382603685', 'EAN13'))
    for (let y = 0; y < frame.height; y++) {
      for (let x = 0; x < frame.width; x++) { frame.data[y * frame.width + x] *= 0.25 + 0.75 * x / frame.width }
    }
    expect(texts(decodeLinear(frame, ALL))).toEqual(['ean_13:7707382603685'])
  })

  it('reports every code in view with its position', async () => {
    const top = await sharp(await barcodePng('7707382603685', 'EAN13', 2)).toBuffer()
    const bottom = await sharp(await barcodePng('7701234567897', 'EAN13', 2)).toBuffer()
    const meta = await sharp(top).metadata()
    const frame = await toLumaFrame(sharp({ create: { width: meta.width ?? 300, height: (meta.height ?? 150) * 2, channels: 3, background: '#ffffff' } })
      .composite([{ input: top, top: 0, left: 0 }, { input: bottom, top: meta.height ?? 150, left: 0 }]).png())
    const found = decodeLinear(frame, ALL)
    expect(texts(found).sort()).toEqual(['ean_13:7701234567897', 'ean_13:7707382603685'])
    const first = found.filter(item => item.text === '7707382603685')[0]
    expect(first.box !== undefined && first.box.y + first.box.height <= 0.5).toBe(true)
    expect(first.rows).toBeGreaterThanOrEqual(2)
  })

  it('refuses a code whose right side is covered instead of guessing digits', async () => {
    const png = await barcodePng('7707382603685', 'EAN13')
    const meta = await sharp(png).metadata()
    const covered = await sharp(png).composite([{
      input: { create: { width: Math.round((meta.width ?? 300) * 0.3), height: meta.height ?? 150, channels: 3, background: '#30343a' } },
      left: Math.round((meta.width ?? 300) * 0.7),
      top: 0
    }]).png().toBuffer()
    expect(decodeLinear(await toLumaFrame(covered), ALL, 2)).toEqual([])
  })

  it('round-trips 60 random EAN-13 codes exactly (seeded)', async () => {
    const random = seeded(20261222)
    for (let n = 0; n < 60; n++) {
      let body = ''
      for (let i = 0; i < 12; i++) { body += Math.floor(random() * 10) }
      const value = body + gs1CheckDigit(body)
      const found = decodeLinear(await toLumaFrame(await barcodePng(value, 'EAN13', 2)), ['ean_13', 'ean_8', 'upc_e', 'code_128'])
      expect(texts(found)).toEqual([`ean_13:${value}`])
    }
  })

  it('reads nothing from 240 frames without codes: noise, stripes, grids, blank (seeded)', () => {
    const random = seeded(7)
    const width = 320
    const height = 200
    let readings = 0
    for (let n = 0; n < 240; n++) {
      const data = new Uint8Array(width * height)
      const kind = n % 4
      const period = 2 + Math.floor(random() * 9)
      const columns: number[] = []
      let dark = false
      while (columns.length < width) {
        const run = 1 + Math.floor(random() * 6)
        for (let k = 0; k < run; k++) { columns.push(dark ? 20 : 235) }
        dark = !dark
      }
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let value = 235
          if (kind === 0) { value = random() * 255 } else if (kind === 1) { value = columns[x] } else if (kind === 2) { value = (Math.floor(x / period) + Math.floor(y / period)) % 2 === 0 ? 20 : 235 } else { value = Math.floor(x / period) % 2 === 0 ? 20 : 235 }
          data[y * width + x] = value
        }
      }
      readings += decodeLinear({ data, width, height }, ALL, 2).length
    }
    expect(readings).toBe(0)
  })
})
