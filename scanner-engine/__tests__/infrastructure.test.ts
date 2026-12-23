/* eslint-disable @typescript-eslint/explicit-function-return-type -- test helpers */
import { createLookupCoordinator, type LookupResult } from '../adapters/product-lookup/lookup'
import { createNativeDecoder } from '../infrastructure/decoders/nativeDecoder'
import { createZxingWasmDecoder } from '../infrastructure/decoders/zxingWasmDecoder'
import { visibleVideoRect } from '../infrastructure/camera/browserCamera'
import { createKeyboardWedge } from '../infrastructure/keyboard/wedge'
import type { Frame } from '../domain/types'

const frame: Frame = {
  luma: { data: new Uint8Array(100 * 50), width: 100, height: 50 },
  rgba: { data: new Uint8ClampedArray(100 * 50 * 4), width: 100, height: 50 },
  drawable: {},
  sequence: 1,
  capturedAt: 0
}

describe('keyboard wedge', () => {
  const key = (value: string, target: unknown = { tagName: 'BODY' }) => ({
    key: value, target, ctrlKey: false, metaKey: false, altKey: false, isComposing: false, repeat: false, preventDefault: jest.fn()
  })
  const type = (handler: (event: ReturnType<typeof key>) => void, text: string, clock: { t: number }, gap: number, target?: unknown): void => {
    for (let i = 0; i < text.length; i++) { clock.t += gap; handler(key(text[i], target)) }
  }

  it('emits a fast burst closed by Enter, keeping leading zeros', () => {
    const clock = { t: 1000 }
    const onScan = jest.fn()
    const handler = createKeyboardWedge({ onScan, now: () => clock.t })
    type(handler, '0012345678905', clock, 8)
    clock.t += 8
    handler(key('Enter'))
    expect(onScan).toHaveBeenCalledWith('0012345678905')
  })

  it('emits two identical intentional scans', () => {
    const clock = { t: 1000 }
    const onScan = jest.fn()
    const handler = createKeyboardWedge({ onScan, now: () => clock.t })
    for (let n = 0; n < 2; n++) { type(handler, '7707382603685', clock, 8); clock.t += 8; handler(key('Enter')); clock.t += 300 }
    expect(onScan).toHaveBeenCalledTimes(2)
  })

  it('ignores human typing, fields, shortcuts and bursts without a terminator', () => {
    const clock = { t: 1000 }
    const onScan = jest.fn()
    const handler = createKeyboardWedge({ onScan, now: () => clock.t })
    type(handler, '7707382603685', clock, 180)
    handler(key('Enter'))
    type(handler, '7707382603685', clock, 8, { tagName: 'INPUT' })
    handler(key('Enter', { tagName: 'INPUT' }))
    type(handler, '7707382603685', clock, 8)
    handler({ ...key('Enter'), ctrlKey: true })
    type(handler, '7707382603685', clock, 8)
    expect(onScan).not.toHaveBeenCalled()
  })

  it('supports Tab as terminator and strips a programmed prefix and suffix', () => {
    const clock = { t: 1000 }
    const onScan = jest.fn()
    const handler = createKeyboardWedge({ onScan, now: () => clock.t, terminators: ['Tab'], prefix: '~', suffix: '#' })
    type(handler, '~PRD-0001#', clock, 8)
    clock.t += 8
    handler(key('Tab'))
    expect(onScan).toHaveBeenCalledWith('PRD-0001')
  })
})

describe('product lookup coordinator', () => {
  const found: LookupResult<{ id: string }> = { status: 'found', product: { id: 'p1' } }

  it('shares one request between concurrent callers and caches the hit', async () => {
    const lookup = jest.fn(async () => found)
    const coordinator = createLookupCoordinator(lookup)
    const [a, b] = await Promise.all([coordinator.find('7707382603685'), coordinator.find('7707382603685')])
    expect(a).toBe(found)
    expect(b).toBe(found)
    await coordinator.find('7707382603685')
    expect(lookup).toHaveBeenCalledTimes(1)
  })

  it('never caches not-found or errors and re-queries after the TTL or an invalidation', async () => {
    let time = 0
    const results: Array<LookupResult<{ id: string }>> = [{ status: 'not_found' }, found, found, found]
    const lookup = jest.fn(async () => results.shift() as LookupResult<{ id: string }>)
    const coordinator = createLookupCoordinator(lookup, { now: () => time, cacheTtlMs: 1000 })
    expect((await coordinator.find('1')).status).toBe('not_found')
    expect((await coordinator.find('1')).status).toBe('found')
    time = 2000
    await coordinator.find('1')
    coordinator.invalidate('1')
    await coordinator.find('1')
    expect(lookup).toHaveBeenCalledTimes(4)
  })

  it('turns a rejected lookup into an error result and aborts on reset', async () => {
    const coordinator = createLookupCoordinator<{ id: string }>(async () => { throw new Error('offline') })
    expect(await coordinator.find('1')).toEqual({ status: 'error', message: 'offline' })
    let signal: AbortSignal | undefined
    const slow = createLookupCoordinator<{ id: string }>((_code, s) => { signal = s; return new Promise(() => undefined) })
    void slow.find('1')
    slow.reset()
    expect(signal?.aborted).toBe(true)
  })

  it('keeps the cache bounded', async () => {
    const lookup = jest.fn(async () => found)
    const coordinator = createLookupCoordinator(lookup, { cacheSize: 2 })
    await coordinator.find('a'); await coordinator.find('b'); await coordinator.find('c')
    await coordinator.find('a')
    expect(lookup).toHaveBeenCalledTimes(4)
  })
})

describe('native detector adapter', () => {
  it('is simply unavailable where the platform has no BarcodeDetector', async () => {
    const decoder = createNativeDecoder({})
    expect(await decoder.supportedFormats()).toEqual([])
    expect(await decoder.decode(frame, ['ean_13'], 0)).toEqual([])
  })

  it('maps results, normalises boxes and disables itself after a platform failure', async () => {
    const detect = jest.fn(async () => [{ rawValue: '7707382603685', format: 'ean_13', boundingBox: { x: 10, y: 5, width: 50, height: 20 } }])
    class Detector {
      static getSupportedFormats = async () => ['ean_13', 'qr_code', 'unknown_future_format']
      detect = detect
    }
    const decoder = createNativeDecoder({ BarcodeDetector: Detector })
    expect(await decoder.supportedFormats()).toEqual(['ean_13', 'qr_code'])
    expect(await decoder.decode(frame, ['ean_13', 'code_128'], 0)).toEqual([
      { text: '7707382603685', format: 'ean_13', decoder: 'native', box: { x: 0.1, y: 0.1, width: 0.5, height: 0.4 } }
    ])
    detect.mockRejectedValueOnce(new Error('service unavailable'))
    expect(await decoder.decode(frame, ['ean_13'], 0)).toEqual([])
    expect(await decoder.supportedFormats()).toEqual([])
  })
})

describe('zxing-wasm adapter', () => {
  it('loads lazily, points the binary at the local URL and filters invalid results', async () => {
    const prepareZXingModule = jest.fn()
    const readBarcodes = jest.fn(async () => [
      { isValid: true, text: 'https://x.test/p/1', format: 'QRCode', position: { topLeft: { x: 10, y: 10 }, topRight: { x: 60, y: 10 }, bottomLeft: { x: 10, y: 40 }, bottomRight: { x: 60, y: 40 } } },
      { isValid: false, text: 'broken', format: 'QRCode' },
      { isValid: true, text: '123', format: 'Code39' }
    ])
    const load = jest.fn(async () => ({ prepareZXingModule, readBarcodes }))
    const decoder = createZxingWasmDecoder({ load, wasmUrl: () => '/_next/static/media/zxing_reader.wasm' })
    expect(load).not.toHaveBeenCalled()
    const found = await decoder.decode(frame, ['qr_code'], 1)
    expect(found).toEqual([{ text: 'https://x.test/p/1', format: 'qr_code', decoder: 'zxing-wasm', box: { x: 0.1, y: 0.2, width: 0.5, height: 0.6 } }])
    const locate = prepareZXingModule.mock.calls[0][0].overrides.locateFile
    expect(locate('zxing_reader.wasm', 'https://cdn.example/')).toBe('/_next/static/media/zxing_reader.wasm')
    await decoder.decode(frame, ['qr_code'], 0)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('reports nothing (and no formats) when the binary cannot be loaded', async () => {
    const decoder = createZxingWasmDecoder({ load: async () => { throw new Error('404') }, wasmUrl: () => '/x.wasm' })
    expect(await decoder.decode(frame, ['qr_code'], 0)).toEqual([])
    expect(await decoder.supportedFormats()).toEqual([])
  })
})

describe('visible video rectangle (object-fit: cover)', () => {
  it('crops the sides of a landscape video shown in a portrait box', () => {
    expect(visibleVideoRect(1280, 720, 360, 640)).toEqual({ x: 437.5, y: 0, width: 405, height: 720 })
  })
  it('uses the whole video when the element has no layout', () => {
    expect(visibleVideoRect(1280, 720, 0, 0)).toEqual({ x: 0, y: 0, width: 1280, height: 720 })
  })
})
