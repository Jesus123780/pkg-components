import type { BarcodeFormat, Detection, ValidationResult } from './types'

const DIGITS = /^\d+$/

/**
 * GS1 mod-10 check digit of `body` (weights 3,1,… from the right).
 * @param body - Digits without the check digit.
 * @returns The check digit as a character.
 */
export const gs1CheckDigit = (body: string): string => {
  let sum = 0
  for (let i = body.length - 1, weight = 3; i >= 0; i--, weight = 4 - weight) {
    sum += (body.charCodeAt(i) - 48) * weight
  }
  return String((10 - (sum % 10)) % 10)
}

/**
 * True for a GTIN-8/12/13/14 with a correct check digit. Always works on strings.
 * @param value - Candidate digits.
 */
export const isValidGtin = (value: string): boolean =>
  DIGITS.test(value) && [8, 12, 13, 14].includes(value.length) &&
  gs1CheckDigit(value.slice(0, -1)) === value[value.length - 1]

/**
 * Expands an 8-digit UPC-E (number system + 6 digits + check) to its 12-digit UPC-A.
 * @param upce - 8 digits.
 * @returns 12 digits, or null when the input is not a UPC-E.
 */
export const upceToUpca = (upce: string): string | null => {
  if (!/^[01]\d{7}$/.test(upce)) { return null }
  const n = upce[0]; const a = upce[1]; const b = upce[2]; const c = upce[3]
  const d = upce[4]; const e = upce[5]; const f = upce[6]; const check = upce[7]
  let body: string
  if (f === '0' || f === '1' || f === '2') { body = `${n}${a}${b}${f}0000${c}${d}${e}` } else if (f === '3') { body = `${n}${a}${b}${c}00000${d}${e}` } else if (f === '4') { body = `${n}${a}${b}${c}${d}00000${e}` } else { body = `${n}${a}${b}${c}${d}${e}0000${f}` }
  return body + check
}

const LENGTHS: Partial<Record<BarcodeFormat, number>> = { ean_13: 13, ean_8: 8, upc_a: 12, upc_e: 8 }

/** Upper bounds: scanned content is untrusted input. */
export interface ValidationLimits {
  /** Linear symbologies (default 80: longest practical Code 128 / GS1-128). */
  maxLinearLength: number
  /** 2D symbologies (default 2048). */
  maxMatrixLength: number
}

export const DEFAULT_LIMITS: ValidationLimits = { maxLinearLength: 80, maxMatrixLength: 2048 }

const MATRIX: readonly BarcodeFormat[] = ['qr_code', 'data_matrix', 'pdf417', 'aztec']
/** GS (0x1D) is the GS1 field separator (FNC1) and must survive; every other C0 control is refused. */
const hasForbiddenControl = (text: string): boolean => {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if ((code < 0x20 && code !== 0x1d && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0x7f) { return true }
  }
  return false
}

/**
 * Structural validation of a decoded value. Never repairs, pads or guesses digits:
 * anything that does not match its symbology is rejected.
 *
 * @param text - Decoded text exactly as the decoder produced it.
 * @param format - Symbology reported by the decoder.
 * @param allowed - Formats enabled by the active profile.
 * @param limits - Length limits.
 */
export const validateCode = (
  text: string,
  format: BarcodeFormat,
  allowed: readonly BarcodeFormat[],
  limits: ValidationLimits = DEFAULT_LIMITS
): ValidationResult => {
  const value = typeof text === 'string' ? text : ''
  if (value.length === 0) { return { valid: false, value, failure: 'empty' } }
  if (!allowed.includes(format)) { return { valid: false, value, failure: 'format_not_allowed' } }

  const matrix = MATRIX.includes(format)
  if (value.length > (matrix ? limits.maxMatrixLength : limits.maxLinearLength)) {
    return { valid: false, value, failure: 'too_long' }
  }
  if (matrix ? value.includes('\u0000') : hasForbiddenControl(value)) {
    return { valid: false, value, failure: 'control_characters' }
  }

  const length = LENGTHS[format]
  if (length !== undefined) {
    if (!DIGITS.test(value)) { return { valid: false, value, failure: 'not_numeric' } }
    if (value.length !== length) { return { valid: false, value, failure: 'wrong_length' } }
    const checked = format === 'upc_e' ? upceToUpca(value) : value
    if (checked === null || !isValidGtin(checked)) { return { valid: false, value, failure: 'checksum' } }
  }
  if (format === 'itf' && (!DIGITS.test(value) || value.length % 2 !== 0)) {
    return { valid: false, value, failure: 'wrong_length' }
  }
  return { valid: true, value }
}

/** @param detection - Decoder output. @param allowed - Enabled formats. @param limits - Length limits. */
export const validateDetection = (
  detection: Detection,
  allowed: readonly BarcodeFormat[],
  limits?: ValidationLimits
): ValidationResult => validateCode(detection.text, detection.format, allowed, limits)

/**
 * Symbology of a code that arrives WITHOUT one (keyboard wedge, manual entry). Only the
 * checksum-bearing retail formats are inferred; everything else is reported as Code 128,
 * the generic carrier, and never reinterpreted as a GTIN.
 *
 * @param value - Text as typed/emitted (already trimmed by the caller).
 */
export const inferFormat = (value: string): BarcodeFormat => {
  if (DIGITS.test(value)) {
    if (value.length === 13 && isValidGtin(value)) { return 'ean_13' }
    if (value.length === 12 && isValidGtin(value)) { return 'upc_a' }
    if (value.length === 8 && isValidGtin(value)) { return 'ean_8' }
  }
  return 'code_128'
}
