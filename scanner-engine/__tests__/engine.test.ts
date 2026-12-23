import { createScanner, type Scanner, type ScannerConfiguration } from '../application/engine'
import {
  type BarcodeDecoder, type BarcodeFormat, type CameraProvider, type Detection, type Frame, ScannerError, type ScanReading
} from '../domain/types'

const WIDTH = 64
const HEIGHT = 64
/** Bright, sharp texture: a frame that counts as proof when the code is absent. */
const sharpLuma = (): Uint8Array => {
  const data = new Uint8Array(WIDTH * HEIGHT)
  for (let i = 0; i < data.length; i++) { data[i] = (i * 37) % 7 < 3 ? 30 : 230 }
  return data
}
const EAN = '7707382603685'
const ean = (text = EAN, rows = 2): Detection => ({ text, format: 'ean_13', decoder: 'fake', rows })
const settle = async (): Promise<void> => { for (let i = 0; i < 30; i++) { await Promise.resolve() } }

interface Harness {
  scanner: Scanner
  step: (ms?: number) => Promise<void>
  confirmed: ScanReading[]
  duplicates: ScanReading[]
  grabs: () => number
  camera: CameraProvider & { opened: number, closed: number, ended: () => void }
  waiting: () => boolean
}

const harness = (
  script: (sequence: number) => Detection[] | Promise<Detection[]>,
  configuration: ScannerConfiguration = {},
  extra: { supported?: BarcodeFormat[], heavy?: BarcodeDecoder, open?: () => Promise<void>, luma?: () => Uint8Array } = {}
): Harness => {
  let time = 1000
  let sequence = 0
  let grabbed = 0
  let pending: (() => void) | null = null
  const ended: Array<() => void> = []
  const camera = {
    opened: 0,
    closed: 0,
    open: async () => { camera.opened++; await extra.open?.(); return { width: 1280, height: 720 } },
    close: () => { camera.closed++ },
    onEnded: (listener: () => void) => { ended.push(listener); return () => undefined },
    capabilities: () => ({ torch: true, zoom: null, focusModes: [], devices: 2 }),
    setTorch: async () => true,
    setZoom: async () => false,
    switchCamera: async () => ({ width: 1280, height: 720 }),
    ended: () => ended.forEach(listener => listener())
  }
  const decoder: BarcodeDecoder = {
    id: 'fake',
    cost: 'low',
    supportedFormats: async () => extra.supported ?? ['ean_13', 'ean_8', 'upc_a', 'code_128'],
    decode: frame => script(frame.sequence)
  }
  const scanner = createScanner({ tier: 'BALANCED', ...configuration }, {
    camera,
    now: () => time,
    decoders: extra.heavy === undefined ? [decoder] : [decoder, extra.heavy],
    frames: {
      grab: (): Frame => { grabbed++; return { luma: { data: extra.luma?.() ?? sharpLuma(), width: WIDTH, height: HEIGHT }, sequence: ++sequence, capturedAt: time } },
      onFrame: (listener) => { pending = listener; return () => { pending = null } }
    }
  })
  const confirmed: ScanReading[] = []
  const duplicates: ScanReading[] = []
  scanner.on('confirmed', reading => confirmed.push(reading))
  scanner.on('duplicate', reading => duplicates.push(reading))
  return {
    scanner,
    confirmed,
    duplicates,
    camera,
    grabs: () => grabbed,
    waiting: () => pending !== null,
    step: async (ms = 250) => {
      time += ms
      const listener = pending
      pending = null
      listener?.()
      await settle()
    }
  }
}

describe('scanner engine', () => {
  it('confirms after agreeing frames and emits once while the product stays in view', async () => {
    const h = harness(() => [ean()])
    await h.scanner.start()
    await h.step()
    expect(h.confirmed).toHaveLength(0)
    for (let i = 0; i < 40; i++) { await h.step() }
    expect(h.confirmed).toHaveLength(1)
    expect(h.confirmed[0]).toMatchObject({ value: EAN, format: 'ean_13', source: 'CAMERA', decoder: 'fake' })
    expect(h.confirmed[0].evidence.frames).toBe(2)
    expect(typeof h.confirmed[0].value).toBe('string')
  })

  it('emits again only after the product left the view and came back', async () => {
    let visible = true
    const empty = new Uint8Array(WIDTH * HEIGHT).fill(225)
    const h = harness(() => (visible ? [ean()] : []), {}, { luma: () => (visible ? sharpLuma() : empty) })
    await h.scanner.start()
    for (let i = 0; i < 4; i++) { await h.step() }
    visible = false
    for (let i = 0; i < 5; i++) { await h.step() }
    visible = true
    for (let i = 0; i < 4; i++) { await h.step() }
    expect(h.confirmed).toHaveLength(2)
  })

  it('does not count the same scene without a reading (blur, glare) as the product leaving', async () => {
    let readable = true
    const h = harness(() => (readable ? [ean()] : []))
    await h.scanner.start()
    for (let i = 0; i < 4; i++) { await h.step() }
    readable = false
    for (let i = 0; i < 7; i++) { await h.step() }
    readable = true
    for (let i = 0; i < 4; i++) { await h.step() }
    expect(h.confirmed).toHaveLength(1)
  })

  it('reads consecutive different products without blocking the next one', async () => {
    const codes = [EAN, '7701234567897', '7702004003508']
    const h = harness(sequence => [ean(codes[Math.min(codes.length - 1, Math.floor((sequence - 1) / 3))], 5)])
    await h.scanner.start()
    for (let i = 0; i < 9; i++) { await h.step() }
    expect(h.confirmed.map(reading => reading.value)).toEqual(codes)
  })

  it('registers "one more unit" through an explicit re-arm', async () => {
    const h = harness(() => [ean()])
    await h.scanner.start()
    for (let i = 0; i < 4; i++) { await h.step() }
    h.scanner.rearm()
    for (let i = 0; i < 4; i++) { await h.step() }
    expect(h.confirmed).toHaveLength(2)
  })

  it('never emits a code that fails its checksum and reports the rejection', async () => {
    const h = harness(() => [ean('7707382603680', 9)])
    const rejected: string[] = []
    h.scanner.on('rejected', event => rejected.push(event.failure))
    await h.scanner.start()
    for (let i = 0; i < 6; i++) { await h.step() }
    expect(h.confirmed).toHaveLength(0)
    expect(rejected).toEqual(['checksum'])
  })

  it('emits nothing while two readings compete and tells the consumer', async () => {
    const h = harness(sequence => [ean(sequence % 2 === 0 ? EAN : '7701234567897')])
    const ambiguous: Detection[][] = []
    const hints: Array<string | null> = []
    h.scanner.on('ambiguous', detections => ambiguous.push(detections))
    h.scanner.on('hint', hint => hints.push(hint))
    await h.scanner.start()
    for (let i = 0; i < 10; i++) { await h.step() }
    expect(h.confirmed).toHaveLength(0)
    expect(ambiguous.length).toBeGreaterThan(0)
    expect(hints).toContain('multiple_codes')
  })

  it('pauses after the first reading in SINGLE mode', async () => {
    const h = harness(() => [ean(EAN, 5)], { duplicates: 'SINGLE' })
    await h.scanner.start()
    await h.step()
    expect(h.confirmed).toHaveLength(1)
    expect(h.scanner.state()).toBe('paused')
    expect(h.waiting()).toBe(false)
  })

  it('processes one frame at a time: a slow decoder never builds a queue', async () => {
    let release: (value: Detection[]) => void = () => undefined
    const h = harness(() => new Promise<Detection[]>((resolve) => { release = resolve }))
    await h.scanner.start()
    await h.step()
    expect(h.grabs()).toBe(1)
    expect(h.waiting()).toBe(false)
    await h.step()
    await h.step()
    expect(h.grabs()).toBe(1)
    release([])
    await settle()
    expect(h.waiting()).toBe(true)
  })

  it('survives a decoder that throws', async () => {
    let calls = 0
    const h = harness(() => { calls++; if (calls < 3) { throw new Error('boom') } return [ean(EAN, 5)] })
    await h.scanner.start()
    for (let i = 0; i < 4; i++) { await h.step() }
    expect(h.confirmed).toHaveLength(1)
    expect(h.scanner.state()).toBe('scanning')
  })

  it('uses the heavy decoder only for formats the light ones cannot read', async () => {
    const heavyDecode = jest.fn(async (): Promise<Detection[]> => [{ text: 'hola', format: 'qr_code', decoder: 'heavy' }])
    const heavy: BarcodeDecoder = { id: 'heavy', cost: 'high', supportedFormats: async () => ['qr_code', 'ean_13'], decode: heavyDecode }
    const retail = harness(() => [ean()], { formats: ['ean_13'] }, { heavy })
    await retail.scanner.start()
    for (let i = 0; i < 4; i++) { await retail.step() }
    expect(heavyDecode).not.toHaveBeenCalled()

    const withQr = harness(() => [], { formats: ['ean_13', 'qr_code'] }, { heavy })
    await withQr.scanner.start()
    for (let i = 0; i < 3; i++) { await withQr.step() }
    expect(heavyDecode).toHaveBeenCalled()
    expect(withQr.confirmed.map(reading => reading.value)).toEqual(['hola'])
  })

  it('releases the camera on stop, is idempotent and survives stop during start', async () => {
    let opened: () => void = () => undefined
    const h = harness(() => [], {}, { open: () => new Promise<void>((resolve) => { opened = resolve }) })
    const starting = h.scanner.start()
    expect(h.scanner.start()).toBe(starting)
    await settle()
    await h.scanner.stop()
    opened()
    await starting
    expect(h.scanner.state()).toBe('stopped')
    expect(h.camera.closed).toBeGreaterThanOrEqual(2)
    expect(h.waiting()).toBe(false)
    await h.scanner.stop()
    await h.scanner.destroy()
    await h.scanner.destroy()
    expect(h.scanner.state()).toBe('destroyed')
  })

  it('opens and closes the camera 100 times without leaving work scheduled', async () => {
    const h = harness(() => [ean()])
    for (let i = 0; i < 100; i++) {
      await h.scanner.start()
      await h.step()
      await h.scanner.stop()
      expect(h.waiting()).toBe(false)
    }
    expect(h.camera.opened).toBe(100)
    expect(h.camera.closed).toBeGreaterThanOrEqual(100)
  })

  it('reports camera failures as typed errors', async () => {
    const denied = harness(() => [], {}, { open: async () => { throw new ScannerError('permission_denied') } })
    const errors: string[] = []
    denied.scanner.on('error', error => errors.push(error.code))
    await denied.scanner.start()
    expect(denied.scanner.state()).toBe('error')

    const lost = harness(() => [])
    lost.scanner.on('error', error => errors.push(error.code))
    await lost.scanner.start()
    lost.camera.ended()
    expect(errors).toEqual(['permission_denied', 'camera_lost'])
    expect(lost.scanner.state()).toBe('error')
  })

  it('fails closed when no decoder can read the requested formats', async () => {
    const h = harness(() => [], { formats: ['qr_code'] })
    const errors: string[] = []
    h.scanner.on('error', error => errors.push(error.code))
    await h.scanner.start()
    expect(errors).toEqual(['decoder_unavailable'])
    expect(h.camera.opened).toBe(0)
  })

  it('accepts discrete sources without de-duplicating them and keeps the code as typed', () => {
    const h = harness(() => [])
    const first = h.scanner.submit('0012345678905\r\n', 'KEYBOARD_WEDGE')
    h.scanner.submit('0012345678905', 'KEYBOARD_WEDGE')
    h.scanner.submit(' PRD-0007 ', 'MANUAL')
    expect(first).toMatchObject({ value: '0012345678905', format: 'ean_13', source: 'KEYBOARD_WEDGE' })
    expect(h.confirmed.map(reading => `${reading.format}:${reading.value}`)).toEqual([
      'ean_13:0012345678905', 'ean_13:0012345678905', 'code_128:PRD-0007'
    ])
    const rejected: string[] = []
    h.scanner.on('rejected', event => rejected.push(event.failure))
    expect(h.scanner.submit('   ', 'MANUAL')).toBeNull()
    expect(h.scanner.submit('A\u0000B', 'MANUAL')).toBeNull()
    expect(rejected).toEqual(['empty', 'control_characters'])
  })

  it('does not settle a still image that holds two different codes', async () => {
    const frame: Frame = { luma: { data: sharpLuma(), width: WIDTH, height: HEIGHT }, sequence: 1, capturedAt: 0 }
    const two = harness(() => [ean(), ean('7701234567897')])
    expect((await two.scanner.scanStill(frame)).status).toBe('ambiguous')
    expect(two.confirmed).toHaveLength(0)
    const one = harness(() => [ean()])
    const result = await one.scanner.scanStill(frame)
    expect(result.status === 'confirmed' && result.reading.source).toBe('IMAGE')
    expect((await harness(() => []).scanner.scanStill(frame)).status).toBe('none')
  })

  it('reports one physical UPC-A as one reading whatever each decoder calls it', async () => {
    const asEan: Detection = { text: '0012345678905', format: 'ean_13', decoder: 'native' }
    const asUpc: Detection = { text: '012345678905', format: 'upc_a', decoder: 'fake' }
    const h = harness(sequence => [sequence % 2 === 0 ? asEan : asUpc])
    await h.scanner.start()
    for (let i = 0; i < 6; i++) { await h.step() }
    expect(h.confirmed.map(reading => `${reading.format}:${reading.value}`)).toEqual(['upc_a:012345678905'])

    const eanOnly = harness(() => [asUpc], { formats: ['ean_13'] })
    await eanOnly.scanner.start()
    for (let i = 0; i < 4; i++) { await eanOnly.step() }
    expect(eanOnly.confirmed.map(reading => `${reading.format}:${reading.value}`)).toEqual(['ean_13:0012345678905'])
  })

  it('retires a light decoder that keeps missing its time budget and lets the heavy one take over', async () => {
    jest.useFakeTimers()
    try {
      const slow: BarcodeDecoder = { id: 'slow-native', cost: 'low', supportedFormats: async () => ['qr_code'], decode: async () => await new Promise<Detection[]>(() => undefined) }
      const heavyDecode = jest.fn(async (): Promise<Detection[]> => [{ text: 'hola', format: 'qr_code', decoder: 'heavy' }])
      const heavy: BarcodeDecoder = { id: 'heavy', cost: 'high', supportedFormats: async () => ['qr_code'], decode: heavyDecode }
      let time = 0
      let pending: (() => void) | null = null
      const scanner = createScanner({ formats: ['qr_code'], tier: 'BALANCED' }, {
        now: () => time,
        decoders: [slow, heavy],
        frames: {
          grab: (): Frame => ({ luma: { data: sharpLuma(), width: WIDTH, height: HEIGHT }, sequence: 1, capturedAt: time }),
          onFrame: (listener) => { pending = listener; return () => { pending = null } }
        }
      })
      const values: string[] = []
      scanner.on('confirmed', reading => values.push(reading.value))
      await scanner.start()
      for (let i = 0; i < 8; i++) {
        time += 1000
        const listener = pending as (() => void) | null
        pending = null
        listener?.()
        await settle()
        jest.advanceTimersByTime(200)
        await settle()
        jest.advanceTimersByTime(3000)
        await settle()
      }
      expect(heavyDecode).toHaveBeenCalled()
      expect(values).toEqual(['hola'])
    } finally {
      jest.useRealTimers()
    }
  })

  it('escalates effort after repeated misses and returns to the fast path on a reading', async () => {
    const efforts: number[] = []
    let visible = false
    const h = harness(() => (visible ? [ean(EAN, 5)] : []), { diagnostics: true })
    h.scanner.on('metrics', metrics => efforts.push(metrics.effort))
    await h.scanner.start()
    for (let i = 0; i < 12; i++) { await h.step(1000) }
    visible = true
    await h.step(1000)
    await h.step(1000)
    expect(efforts).toContain(1)
    expect(efforts).toContain(2)
    expect(efforts[efforts.length - 1]).toBe(0)
  })
})
