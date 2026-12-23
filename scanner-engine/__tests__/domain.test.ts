import { candidateKey, TemporalConfirmer } from '../domain/confirmation'
import { PresencePolicy } from '../domain/duplicates'
import type { Detection } from '../domain/types'
import { gs1CheckDigit, inferFormat, isValidGtin, upceToUpca, validateCode } from '../domain/validation'

const RETAIL = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'] as const
const ean = (text: string, extra: Partial<Detection> = {}): Detection => ({ text, format: 'ean_13', decoder: 'linear', ...extra })

describe('validation', () => {
  it('verifies GS1 check digits on strings and keeps leading zeros', () => {
    expect(gs1CheckDigit('770738260368')).toBe('5')
    expect(isValidGtin('7707382603685')).toBe(true)
    expect(isValidGtin('7707382603686')).toBe(false)
    expect(isValidGtin('00012345678905')).toBe(true)
    expect(validateCode('0012345678905', 'ean_13', RETAIL)).toEqual({ valid: true, value: '0012345678905' })
  })

  it('rejects instead of repairing: wrong length, checksum, letters', () => {
    expect(validateCode('770738260368', 'ean_13', RETAIL).failure).toBe('wrong_length')
    expect(validateCode('7707382603680', 'ean_13', RETAIL).failure).toBe('checksum')
    expect(validateCode('77073826036O5', 'ean_13', RETAIL).failure).toBe('not_numeric')
    expect(validateCode('', 'code_128', RETAIL).failure).toBe('empty')
  })

  it('validates UPC-E through its UPC-A expansion', () => {
    expect(upceToUpca('01234565')).toBe('012345000065')
    expect(validateCode('01234565', 'upc_e', RETAIL).valid).toBe(true)
    expect(validateCode('01234566', 'upc_e', RETAIL).failure).toBe('checksum')
  })

  it('treats content as untrusted: limits, control characters, disabled formats', () => {
    expect(validateCode('A'.repeat(81), 'code_128', RETAIL).failure).toBe('too_long')
    expect(validateCode('AB\u0001C', 'code_128', RETAIL).failure).toBe('control_characters')
    expect(validateCode('(01)123\u001d(10)L1', 'code_128', RETAIL).valid).toBe(true)
    expect(validateCode('x'.repeat(2049), 'qr_code', RETAIL).failure).toBe('too_long')
    expect(validateCode('<script>alert(1)</script>', 'qr_code', RETAIL)).toEqual({ valid: true, value: '<script>alert(1)</script>' })
    expect(validateCode('7707382603685', 'ean_13', ['qr_code']).failure).toBe('format_not_allowed')
  })

  it('never reinterprets an internal code as a GTIN', () => {
    expect(inferFormat('7707382603685')).toBe('ean_13')
    expect(inferFormat('7707382603680')).toBe('code_128')
    expect(inferFormat('000123')).toBe('code_128')
    expect(inferFormat('PRD-001')).toBe('code_128')
  })
})

describe('temporal confirmation', () => {
  it('needs two frames for a long retail code and one when four scan lines agree', () => {
    const slow = new TemporalConfirmer()
    expect(slow.observe([ean('7707382603685', { rows: 2 })], 0).confirmed).toHaveLength(0)
    expect(slow.observe([ean('7707382603685', { rows: 2 })], 100).confirmed).toHaveLength(1)
    const fast = new TemporalConfirmer()
    expect(fast.observe([ean('7707382603685', { rows: 5 })], 0).confirmed).toHaveLength(1)
  })

  it('accepts two decoders agreeing on one frame', () => {
    const confirmer = new TemporalConfirmer()
    const seen = confirmer.observe([ean('7707382603685'), ean('7707382603685', { decoder: 'native' })], 0)
    expect(seen.confirmed).toHaveLength(1)
  })

  it('asks three frames of short or weakly protected symbologies', () => {
    const confirmer = new TemporalConfirmer()
    const code: Detection = { text: 'PRD-001', format: 'code_128', decoder: 'linear', rows: 9 }
    expect(confirmer.observe([code], 0).confirmed).toHaveLength(0)
    expect(confirmer.observe([code], 100).confirmed).toHaveLength(0)
    expect(confirmer.observe([code], 200).confirmed).toHaveLength(1)
  })

  it('ignores a short code read from part of a long one', () => {
    const confirmer = new TemporalConfirmer()
    const partial: Detection = { text: '01234565', format: 'upc_e', decoder: 'zxing-wasm' }
    for (let frame = 0; frame < 5; frame++) {
      const seen = confirmer.observe(frame % 2 === 0 ? [partial] : [ean('7707382603685', { rows: 2 })], frame * 100)
      expect(seen.confirmed.every(item => item.format === 'ean_13')).toBe(true)
    }
  })

  it('does not confirm while two readings of the same symbol compete', () => {
    const confirmer = new TemporalConfirmer()
    let ambiguous = false
    for (let frame = 0; frame < 8; frame++) {
      const seen = confirmer.observe([ean(frame % 2 === 0 ? '7707382603685' : '7701234567897', { rows: 2 })], frame * 100)
      expect(seen.confirmed).toHaveLength(0)
      ambiguous = ambiguous || seen.ambiguous !== null
    }
    expect(ambiguous).toBe(true)
  })

  it('prefers the code at the centre when two products are in view', () => {
    const confirmer = new TemporalConfirmer()
    const centre = ean('7707382603685', { rows: 2, box: { x: 0.4, y: 0.45, width: 0.2, height: 0.1 } })
    const edge = ean('7701234567897', { rows: 2, box: { x: 0.0, y: 0.0, width: 0.2, height: 0.1 } })
    confirmer.observe([centre, edge], 0)
    const seen = confirmer.observe([centre, edge], 100)
    expect(seen.confirmed.map(item => item.text)).toEqual(['7707382603685'])
  })

  it('forgets a candidate that left the view', () => {
    const confirmer = new TemporalConfirmer()
    confirmer.observe([ean('7707382603685', { rows: 2 })], 0)
    expect(confirmer.observe([], 2000).confirmed).toHaveLength(0)
    expect(confirmer.observe([ean('7707382603685', { rows: 2 })], 2100).confirmed).toHaveLength(0)
  })
})

describe('duplicate policy (presence)', () => {
  const key = candidateKey('ean_13', '7707382603685')
  const other = candidateKey('ean_13', '7701234567897')

  it('A/E: a product that stays in view for ten seconds is one event', () => {
    const policy = new PresencePolicy('CONTINUOUS')
    let emitted = 0
    for (let t = 0; t <= 10_000; t += 125) {
      policy.frame([key], t, true)
      if (policy.admit(key, t) === 'emit') { emitted++ }
    }
    expect(emitted).toBe(1)
  })

  it('B: removed and shown again is a new event', () => {
    const policy = new PresencePolicy('CONTINUOUS')
    expect(policy.admit(key, 0)).toBe('emit')
    for (let t = 125; t <= 1250; t += 125) { policy.frame([], t, true) }
    expect(policy.admit(key, 1375)).toBe('emit')
  })

  it('F: a brief or blurry loss is not a new presentation', () => {
    const policy = new PresencePolicy('CONTINUOUS')
    expect(policy.admit(key, 0)).toBe('emit')
    for (let t = 125; t <= 500; t += 125) { policy.frame([], t, true) }
    expect(policy.admit(key, 625)).toBe('present')
    for (let t = 750; t <= 2500; t += 125) { policy.frame([], t, false) }
    expect(policy.admit(key, 2625)).toBe('present')
    // Unseen for longer than maxAbsenceMs: gone, whatever the frames looked like.
    for (let t = 2750; t <= 5250; t += 125) { policy.frame([], t, false) }
    expect(policy.admit(key, 5375)).toBe('emit')
  })

  it('D: a different product is admitted immediately', () => {
    const policy = new PresencePolicy('CONTINUOUS')
    expect(policy.admit(key, 0)).toBe('emit')
    policy.frame([other], 125, true)
    expect(policy.admit(other, 125)).toBe('emit')
  })

  it('C: a second identical unit needs the code to leave the view or an explicit re-arm', () => {
    const policy = new PresencePolicy('CONTINUOUS')
    expect(policy.admit(key, 0)).toBe('emit')
    expect(policy.admit(key, 500)).toBe('present')
    policy.rearm(key)
    expect(policy.admit(key, 600)).toBe('emit')
  })

  it('counts once per session in INVENTORY_COUNT and reports the repeat once', () => {
    const policy = new PresencePolicy('INVENTORY_COUNT')
    expect(policy.admit(key, 0)).toBe('emit')
    for (let t = 125; t <= 1250; t += 125) { policy.frame([], t, true) }
    expect(policy.admit(key, 1375)).toBe('duplicate')
    expect(policy.admit(key, 1500)).toBe('present')
  })

  it('emits a single reading in SINGLE', () => {
    const policy = new PresencePolicy('SINGLE')
    expect(policy.admit(key, 0)).toBe('emit')
    expect(policy.admit(other, 100)).toBe('present')
  })
})
