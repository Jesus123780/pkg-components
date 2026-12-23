import type { BarcodeDecoder, BarcodeFormat, Box, DecodeEffort, Detection, Frame, LumaFrame } from '../../domain/types'
import { gs1CheckDigit, upceToUpca } from '../../domain/validation'

/**
 * Own scan-line decoder for the retail linear symbologies: EAN-13, EAN-8, UPC-A, UPC-E,
 * Code 128 and Code 39. Pure TypeScript, no dependencies, works on a luminance plane.
 *
 * Why it exists: it reads the codes a shop sells every day without downloading a WASM
 * binary, and its local threshold handles uneven light, which row-global binarisers miss.
 *
 * Safety rules (a wrong product is worse than no reading):
 *  - every symbol needs quiet zones, guard patterns and per-character pattern distance
 *    below a strict bound with a margin over the runner-up;
 *  - check digits are verified, never repaired;
 *  - a value is reported only when at least two independent scan lines agree.
 */

const SUPPORTED: readonly BarcodeFormat[] = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39']

const L_BITS = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const toRuns = (bits: string): number[] => {
  const runs: number[] = []
  let length = 1
  for (let i = 1; i < bits.length; i++) {
    if (bits[i] === bits[i - 1]) { length++ } else { runs.push(length); length = 1 }
  }
  runs.push(length)
  return runs
}
/** Odd parity (L) and, with the same widths, the right-hand (R) set. */
const L_RUNS = L_BITS.map(toRuns)
/** Even parity (G): L mirrored. */
const G_RUNS = L_RUNS.map(runs => runs.slice().reverse())
const EAN13_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
/** UPC-E parity for number system 0, indexed by check digit (number system 1 is the inverse). */
const UPCE_PARITY = ['GGGLLL', 'GGLGLL', 'GGLLGL', 'GGLLLG', 'GLGGLL', 'GLLGGL', 'GLLLGG', 'GLGLGL', 'GLGLLG', 'GLLGLG']

const CODE128 = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212',
  '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131',
  '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321',
  '112313', '132113', '132311', '211313', '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121',
  '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114',
  '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', '111242', '121142', '121241', '114212',
  '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113',
  '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412', '211214', '211232'
].map(pattern => pattern.split('').map(Number))
const CODE128_STOP = [2, 3, 3, 1, 1, 1, 2]
export const CODE128_PATTERNS: readonly number[][] = CODE128

const CODE39_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*'
/** Nine elements per character (bar first); a set bit is a wide element. Exactly three are wide. */
const CODE39_BITS = [
  0x034, 0x121, 0x061, 0x160, 0x031, 0x130, 0x070, 0x025, 0x124, 0x064,
  0x109, 0x049, 0x148, 0x019, 0x118, 0x058, 0x00D, 0x10C, 0x04C, 0x01C,
  0x103, 0x043, 0x142, 0x013, 0x112, 0x052, 0x007, 0x106, 0x046, 0x016,
  0x181, 0x0C1, 0x1C0, 0x091, 0x190, 0x0D0, 0x085, 0x184, 0x0C4, 0x0A8,
  0x0A2, 0x08A, 0x02A, 0x094
]

const MAX_EDGES = 640
/** Minimum local contrast for an edge, per effort: faint codes (glare, haze) are only attempted late. */
const MIN_CONTRAST = [28, 20, 12]

interface Hit { text: string, format: BarcodeFormat, from: number, to: number }

/** Edge positions (sub-pixel) of one line. Even runs are dark, odd runs are light. */
function findEdges (line: Float32Array, n: number, out: Float32Array, minContrast: number): number {
  const radius = 24
  let count = 0
  let dark = false
  let previous = line[0]
  let low = 255
  let high = 0
  let refreshAt = 0
  for (let x = 1; x < n; x++) {
    if (x >= refreshAt) {
      low = 255; high = 0
      const from = x - radius < 0 ? 0 : x - radius
      const to = x + radius > n ? n : x + radius
      for (let k = from; k < to; k += 2) {
        const sample = line[k]
        if (sample < low) { low = sample }
        if (sample > high) { high = sample }
      }
      refreshAt = x + 4
    }
    const value = line[x]
    if (high - low >= minContrast) {
      const threshold = (low + high) / 2
      const isDark = value < threshold
      if (isDark !== dark) {
        const delta = value - previous
        out[count++] = delta === 0 ? x : x - 1 + (threshold - previous) / delta
        dark = isDark
        if (count >= MAX_EDGES) { break }
      }
    }
    previous = value
  }
  return count
}

/** Best digit (0–9, +10 per table index) for 4 runs starting at `start`, or -1. */
function matchDigit (widths: Float32Array, start: number, total: number, tables: number[][][]): number {
  const moduleWidth = total / 7
  let best = -1
  let bestError = 1e9
  let second = 1e9
  for (let t = 0; t < tables.length; t++) {
    for (let d = 0; d < 10; d++) {
      const pattern = tables[t][d]
      let error = 0
      for (let i = 0; i < 4; i++) {
        const diff = widths[start + i] / moduleWidth - pattern[i]
        error += diff * diff
      }
      if (error < bestError) { second = bestError; bestError = error; best = t * 10 + d } else if (error < second) { second = error }
    }
  }
  return bestError < 0.9 && second - bestError > 0.35 ? best : -1
}

const near = (value: number, target: number, tolerance: number): boolean => Math.abs(value - target) <= target * tolerance

/** EAN-13 / EAN-8 / UPC-E starting at the bar run `i`. */
function readEanFamily (widths: Float32Array, i: number, count: number, wants: Record<string, boolean>, hits: Hit[]): void {
  const guard = (widths[i] + widths[i + 1] + widths[i + 2]) / 3
  if (!near(widths[i], guard, 0.6) || !near(widths[i + 1], guard, 0.6) || !near(widths[i + 2], guard, 0.6)) { return }
  if (i > 0 && widths[i - 1] < guard * 4) { return }

  const layouts = [
    { kind: 'ean_13', half: 24, runs: 59, modules: 95 },
    { kind: 'ean_8', half: 16, runs: 43, modules: 67 },
    { kind: 'upc_e', half: 24, runs: 33, modules: 51 }
  ]
  for (let l = 0; l < layouts.length; l++) {
    const layout = layouts[l]
    const upce = layout.kind === 'upc_e'
    if (layout.kind === 'ean_13' ? !(wants.ean_13 || wants.upc_a) : !wants[layout.kind]) { continue }
    if (i + layout.runs > count) { continue }
    if (i + layout.runs < count && widths[i + layout.runs] < guard * 4) { continue }
    let total = 0
    for (let k = 0; k < layout.runs; k++) { total += widths[i + k] }
    const moduleWidth = total / layout.modules
    if (!near(guard, moduleWidth, 0.75)) { continue }

    let ok = true
    let text = ''
    let parity = ''
    const leftDigits = layout.half / 4
    // Module width is tracked character by character (curved surfaces and perspective change it
    // along the code): each character must be close to its neighbour, not to a global average.
    let local = guard
    for (let d = 0; d < leftDigits && ok; d++) {
      const start = i + 3 + d * 4
      const width = widths[start] + widths[start + 1] + widths[start + 2] + widths[start + 3]
      if (!near(width / 7, local, 0.3)) { ok = false; break }
      local = width / 7
      const match = matchDigit(widths, start, width, layout.kind === 'ean_8' ? [L_RUNS] : [L_RUNS, G_RUNS])
      if (match < 0) { ok = false; break }
      text += match % 10
      parity += match >= 10 ? 'G' : 'L'
    }
    if (!ok) { continue }

    const middle = i + 3 + layout.half
    if (upce) {
      for (let k = 0; k < 6; k++) { if (!near(widths[middle + k], local, 0.65)) { ok = false } }
      if (!ok) { continue }
      let system = '0'
      let check = UPCE_PARITY.indexOf(parity)
      if (check < 0) {
        system = '1'
        check = UPCE_PARITY.indexOf(parity.replace(/[LG]/g, letter => (letter === 'L' ? 'G' : 'L')))
      }
      if (check < 0) { continue }
      const value = `${system}${text}${check}`
      const expanded = upceToUpca(value)
      if (expanded === null || gs1CheckDigit(expanded.slice(0, -1)) !== expanded[11]) { continue }
      hits.push({ text: value, format: 'upc_e', from: i, to: i + layout.runs })
      return
    }

    for (let k = 0; k < 5; k++) { if (!near(widths[middle + k], local, 0.65)) { ok = false } }
    for (let d = 0; d < leftDigits && ok; d++) {
      const start = middle + 5 + d * 4
      const width = widths[start] + widths[start + 1] + widths[start + 2] + widths[start + 3]
      if (!near(width / 7, local, 0.3)) { ok = false; break }
      local = width / 7
      const match = matchDigit(widths, start, width, [L_RUNS])
      if (match < 0) { ok = false; break }
      text += match % 10
    }
    for (let k = 0; k < 3 && ok; k++) { if (!near(widths[middle + 5 + layout.half + k], local, 0.65)) { ok = false } }
    if (!ok) { continue }
    if (layout.kind === 'ean_13') {
      const first = EAN13_PARITY.indexOf(parity)
      if (first < 0) { continue }
      text = first + text
    }
    if (gs1CheckDigit(text.slice(0, -1)) !== text[text.length - 1]) { continue }
    if (layout.kind === 'ean_8') {
      hits.push({ text, format: 'ean_8', from: i, to: i + layout.runs })
    } else if (text[0] === '0' && wants.upc_a) {
      // An EAN-13 with a leading zero IS a UPC-A: reported as the 12-digit code when UPC-A is enabled.
      hits.push({ text: text.slice(1), format: 'upc_a', from: i, to: i + layout.runs })
    } else if (wants.ean_13) {
      hits.push({ text, format: 'ean_13', from: i, to: i + layout.runs })
    }
    return
  }
}

function matchCode128 (widths: Float32Array, start: number): number {
  let total = 0
  for (let i = 0; i < 6; i++) { total += widths[start + i] }
  const moduleWidth = total / 11
  let best = -1
  let bestError = 1e9
  let second = 1e9
  for (let code = 0; code < CODE128.length; code++) {
    const pattern = CODE128[code]
    let error = 0
    for (let i = 0; i < 6; i++) {
      const diff = widths[start + i] / moduleWidth - pattern[i]
      error += diff * diff
      if (error >= second) { break }
    }
    if (error < bestError) { second = bestError; bestError = error; best = code } else if (error < second) { second = error }
  }
  return bestError < 0.6 && second - bestError > 0.3 ? best : -1
}

const START_A = 103
const START_B = 104
const START_C = 105

/** Code 128 starting at the bar run `i`. */
function readCode128 (widths: Float32Array, i: number, count: number, hits: Hit[]): void {
  if (i + 6 + 6 + 7 > count) { return }
  let startWidth = 0
  for (let k = 0; k < 6; k++) { startWidth += widths[i + k] }
  const moduleWidth = startWidth / 11
  if (i > 0 && widths[i - 1] < moduleWidth * 5) { return }
  // Only the three start symbols are tried here, so a line full of noise stays cheap.
  let start = -1
  for (let code = START_A; code <= START_C && start < 0; code++) {
    let error = 0
    for (let k = 0; k < 6; k++) {
      const diff = widths[i + k] / moduleWidth - CODE128[code][k]
      error += diff * diff
    }
    if (error < 0.5) { start = code }
  }
  if (start < 0) { return }

  const codes: number[] = []
  let local = moduleWidth
  let position = i + 6
  let end = -1
  while (position + 7 <= count && codes.length < 90) {
    // Stop pattern: 7 runs, 13 modules, then the quiet zone.
    let stopWidth = 0
    for (let k = 0; k < 7; k++) { stopWidth += widths[position + k] }
    const stopModule = stopWidth / 13
    if (near(stopModule, local, 0.3)) {
      let error = 0
      for (let k = 0; k < 7; k++) {
        const diff = widths[position + k] / stopModule - CODE128_STOP[k]
        error += diff * diff
      }
      if (error < 0.6 && (position + 7 >= count || widths[position + 7] >= local * 5)) { end = position + 7; break }
    }
    let symbolWidth = 0
    for (let k = 0; k < 6; k++) { symbolWidth += widths[position + k] }
    if (!near(symbolWidth / 11, local, 0.3)) { return }
    local = symbolWidth / 11
    const code = matchCode128(widths, position)
    if (code < 0 || code >= START_A) { return }
    codes.push(code)
    position += 6
  }
  if (end < 0 || codes.length < 2) { return }

  const check = codes[codes.length - 1]
  let sum = start
  for (let k = 0; k < codes.length - 1; k++) { sum += codes[k] * (k + 1) }
  if (sum % 103 !== check) { return }

  let set = start === START_A ? 'A' : start === START_B ? 'B' : 'C'
  let shift = false
  let text = ''
  for (let k = 0; k < codes.length - 1; k++) {
    const code = codes[k]
    const active = shift ? (set === 'A' ? 'B' : 'A') : set
    shift = false
    if (active === 'C') {
      if (code < 100) { text += code < 10 ? `0${code}` : String(code) } else if (code === 100) { set = 'B' } else if (code === 101) { set = 'A' } else if (k > 0) { text += '\u001d' } // FNC1 as GS1 separator; in first position it only flags GS1-128
      continue
    }
    if (code < 64) { text += String.fromCharCode(code + 32); continue }
    if (code < 96) { text += String.fromCharCode(active === 'A' ? code - 64 : code + 32); continue }
    if (code === 98) { shift = true } else if (code === 99) { set = 'C' } else if (code === 100 && active === 'A') { set = 'B' } else if (code === 101 && active === 'B') { set = 'A' } else if (code === 102 && k > 0) { text += '\u001d' }
  }
  if (text.length === 0) { return }
  hits.push({ text, format: 'code_128', from: i, to: end })
}

/** Character index in CODE39_ALPHABET for the nine runs at `start`, or -1. */
function matchCode39 (widths: Float32Array, start: number): number {
  let low = 1e9
  let high = 0
  for (let k = 0; k < 9; k++) {
    const width = widths[start + k]
    if (width < low) { low = width }
    if (width > high) { high = width }
  }
  // Wide elements are 2–3 narrow ones: without a clear gap the character is not trusted.
  if (high < low * 1.7) { return -1 }
  const threshold = (low + high) / 2
  let bits = 0
  let wide = 0
  for (let k = 0; k < 9; k++) {
    const width = widths[start + k]
    if (Math.abs(width - threshold) < (high - low) * 0.15) { return -1 }
    if (width > threshold) { bits |= 1 << (8 - k); wide++ }
  }
  return wide === 3 ? CODE39_BITS.indexOf(bits) : -1
}

/** Code 39 starting at the bar run `i` (a `*` start character). */
function readCode39 (widths: Float32Array, i: number, count: number, hits: Hit[]): void {
  if (i + 9 + 1 + 9 + 1 + 9 > count) { return }
  const asterisk = CODE39_ALPHABET.length - 1
  if (matchCode39(widths, i) !== asterisk) { return }
  let narrow = 1e9
  for (let k = 0; k < 9; k++) { if (widths[i + k] < narrow) { narrow = widths[i + k] } }
  if (i > 0 && widths[i - 1] < narrow * 5) { return }
  let text = ''
  let position = i + 9
  while (position + 10 <= count && text.length < 80) {
    if (widths[position] > narrow * 3.5) { return } // inter-character gap is one narrow element
    const index = matchCode39(widths, position + 1)
    if (index < 0) { return }
    position += 10
    if (index === asterisk) {
      if (text.length === 0 || (position < count && widths[position] < narrow * 5)) { return }
      hits.push({ text, format: 'code_39', from: i, to: position })
      return
    }
    text += CODE39_ALPHABET[index]
  }
}

interface Vote { text: string, format: BarcodeFormat, rows: number, minX: number, minY: number, maxX: number, maxY: number }

interface Scratch { line: Float32Array, edges: Float32Array, widths: Float32Array }

const scratch: Scratch = { line: new Float32Array(0), edges: new Float32Array(MAX_EDGES), widths: new Float32Array(MAX_EDGES) }

const ANGLES: readonly number[][] = [
  [0],
  [0, 90, 30, -30, 60, -60],
  [0, 90, 30, -30, 60, -60, 15, -15, 45, -45, 75, -75]
]

/**
 * Decodes the linear codes present in a luminance plane.
 *
 * @param luma - Luminance plane.
 * @param formats - Enabled symbologies (others are not attempted).
 * @param effort - 0: horizontal lines; 1: plus vertical and ±30°/±60°; 2: every 15° and inverted codes.
 * @returns Values on which at least two scan lines agree, most agreed first.
 */
export function decodeLinear (luma: LumaFrame, formats: readonly BarcodeFormat[], effort: DecodeEffort = 0): Detection[] {
  const { data, width, height } = luma
  const wants: Record<string, boolean> = {}
  let any = false
  for (let i = 0; i < formats.length; i++) {
    if (SUPPORTED.includes(formats[i])) { wants[formats[i]] = true; any = true }
  }
  if (!any || width < 32 || height < 8) { return [] }

  const diagonal = Math.ceil(Math.sqrt(width * width + height * height)) + 2
  if (scratch.line.length < diagonal) { scratch.line = new Float32Array(diagonal) }
  const { line, edges, widths } = scratch
  const votes: Vote[] = []
  const spacing = Math.max(4, Math.round(Math.min(width, height) / 64))
  const hits: Hit[] = []
  const polarities = effort === 2 ? 2 : 1

  const scan = (x0: number, y0: number, dx: number, dy: number, n: number): void => {
    if (n < 40) { return }
    if (dy === 0 && y0 >= 1 && y0 < height - 1) {
      const row = Math.round(y0) * width
      for (let k = 0; k < n; k++) {
        const index = row + Math.round(x0) + k
        line[k] = (data[index - width] + data[index] + data[index + width]) / 3
      }
    } else {
      for (let k = 0; k < n; k++) { line[k] = data[Math.round(y0 + dy * k) * width + Math.round(x0 + dx * k)] }
    }
    const edgeCount = findEdges(line, n, edges, MIN_CONTRAST[effort])
    if (edgeCount < 20) { return }
    const runs = edgeCount - 1
    hits.length = 0
    for (let polarity = 0; polarity < polarities; polarity++) {
      for (let direction = 0; direction < 2; direction++) {
        for (let k = 0; k < runs; k++) {
          widths[k] = direction === 0 ? edges[k + 1] - edges[k] : edges[runs - k] - edges[runs - k - 1]
        }
        // Forward: even runs are dark. Reversed: run j is original run (runs-1-j).
        const firstBar = ((direction === 0 ? 0 : (runs - 1) % 2) + polarity) % 2
        const before = hits.length
        for (let i = firstBar; i + 19 <= runs; i += 2) {
          if (wants.ean_13 || wants.upc_a || wants.ean_8 || wants.upc_e) { readEanFamily(widths, i, runs, wants, hits) }
          if (wants.code_128) { readCode128(widths, i, runs, hits) }
          if (wants.code_39) { readCode39(widths, i, runs, hits) }
        }
        if (direction === 1) {
          for (let h = before; h < hits.length; h++) {
            const from = runs - hits[h].to
            hits[h].to = runs - hits[h].from
            hits[h].from = from
          }
        }
      }
    }
    const counted: string[] = []
    for (let h = 0; h < hits.length; h++) {
      const hit = hits[h]
      const key = `${hit.format}:${hit.text}`
      const ax = x0 + dx * edges[hit.from]; const ay = y0 + dy * edges[hit.from]
      const bx = x0 + dx * edges[hit.to]; const by = y0 + dy * edges[hit.to]
      let vote: Vote | undefined
      for (let v = 0; v < votes.length; v++) { if (votes[v].format === hit.format && votes[v].text === hit.text) { vote = votes[v] } }
      if (vote === undefined) {
        vote = { text: hit.text, format: hit.format, rows: 0, minX: width, minY: height, maxX: 0, maxY: 0 }
        votes.push(vote)
      }
      if (!counted.includes(key)) { counted.push(key); vote.rows += 1 }
      vote.minX = Math.min(vote.minX, ax, bx); vote.maxX = Math.max(vote.maxX, ax, bx)
      vote.minY = Math.min(vote.minY, ay, by); vote.maxY = Math.max(vote.maxY, ay, by)
    }
  }

  const angles = ANGLES[effort]
  for (let a = 0; a < angles.length; a++) {
    const angle = angles[a]
    if (angle === 0) {
      for (let y = spacing; y < height - spacing; y += spacing) { scan(0, y, 1, 0, width) }
    } else if (angle === 90) {
      for (let x = spacing; x < width - spacing; x += spacing) { scan(x, 0, 0, 1, height) }
    } else {
      const radians = angle * Math.PI / 180
      const dx = Math.cos(radians)
      const dy = Math.sin(radians)
      const reach = (Math.abs(dx) * height + Math.abs(dy) * width) / 2
      const step = spacing * 2
      for (let offset = -reach + step; offset < reach; offset += step) {
        // Line through the point centre + offset·normal, clipped to the frame.
        const px = width / 2 - dy * offset
        const py = height / 2 + dx * offset
        let tMin = -1e9
        let tMax = 1e9
        const clip = (origin: number, delta: number, limit: number): void => {
          if (delta === 0) { return }
          const t1 = (0 - origin) / delta
          const t2 = (limit - 1 - origin) / delta
          tMin = Math.max(tMin, Math.min(t1, t2))
          tMax = Math.min(tMax, Math.max(t1, t2))
        }
        clip(px, dx, width)
        clip(py, dy, height)
        const from = Math.ceil(tMin) + 1
        const n = Math.floor(tMax) - from - 1
        if (n > 0) { scan(px + dx * from, py + dy * from, dx, dy, n) }
      }
    }
    // Every line of an orientation is scanned (a second code elsewhere must be seen); only
    // further orientations are skipped once something is agreed on.
    if (votes.some(vote => vote.rows >= 2)) { break }
  }

  const agreed = votes.filter(vote => vote.rows >= 2).sort((a, b) => b.rows - a.rows)
  const hasLong = agreed.some(vote => vote.format === 'ean_13' || vote.format === 'upc_a')
  const result: Detection[] = []
  for (let v = 0; v < agreed.length; v++) {
    const vote = agreed[v]
    // A short code voted next to a long one is a partial crossing of the long code.
    if (hasLong && (vote.format === 'ean_8' || vote.format === 'upc_e')) { continue }
    const box: Box = {
      x: vote.minX / width,
      y: vote.minY / height,
      width: Math.max(1, vote.maxX - vote.minX) / width,
      height: Math.max(1, vote.maxY - vote.minY) / height
    }
    result.push({ text: vote.text, format: vote.format, decoder: 'linear', rows: vote.rows, box })
  }
  return result
}

/** Decoder port over {@link decodeLinear}. Always available, nothing to load. */
export const createLinearDecoder = (): BarcodeDecoder => ({
  id: 'linear',
  cost: 'low',
  supportedFormats: () => Promise.resolve(SUPPORTED),
  decode: (frame: Frame, formats: readonly BarcodeFormat[], effort: DecodeEffort) => decodeLinear(frame.luma, formats, effort)
})
