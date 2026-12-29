import type { BarcodeDecoder, Detection, Frame } from '../domain/types'
import { readQrImage } from '../infrastructure/readQrImage'

const QR = '000201010211 «exacto» 6304ABCD'
const decoder = (texts: string[]): BarcodeDecoder => ({
  id: 'fake', cost: 'low', supportedFormats: async () => ['qr_code'], decode: async () => texts.map((text): Detection => ({ text, format: 'qr_code', decoder: 'fake' }))
})
const frame = async (): Promise<Frame> => ({ luma: { data: new Uint8ClampedArray(4), width: 2, height: 2 }, sequence: 0, capturedAt: 0 }) as unknown as Frame

describe('readQrImage', () => {
  it.each([
    ['one code: its exact text', [QR, QR], { status: 'read', value: QR }],
    ['two different codes: it does not choose', [QR, 'other'], { status: 'ambiguous' }],
    ['no code', [], { status: 'none' }]
  ])('%s', async (_name, texts, expected) => {
    expect(await readQrImage(new Blob(), frame, [decoder(texts)])).toEqual(expected)
  })
})
