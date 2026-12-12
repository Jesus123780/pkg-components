import { resolvePopoverLeft, resolvePopoverMaxHeight } from './index'

describe('resolvePopoverLeft', () => {
  it('keeps the default anchor when the popover fits', () => {
    expect(resolvePopoverLeft(100, 1440)).toBe(0)
  })

  it('shifts left by the overflow when the trigger sits near the right edge', () => {
    // 1000 + 760 = 1760; visible limit 1440 - 12 = 1428 → overflow 332
    expect(resolvePopoverLeft(1000, 1440)).toBe(-332)
  })

  it('never shifts beyond the left viewport margin on narrow screens', () => {
    // width = 400 - 24 = 376; wrapper at 200 → overflow 188, the full shift fits (200 - 12)
    expect(resolvePopoverLeft(200, 400)).toBe(-188)
    // wrapper already at the margin: nothing to shift
    expect(resolvePopoverLeft(12, 400)).toBe(0)
    expect(resolvePopoverLeft(40, 400)).toBe(-28)
  })
})

describe('resolvePopoverMaxHeight', () => {
  it('limits the height to the space below the trigger', () => {
    // 900 - 200 - 10 (gap) - 12 (margin)
    expect(resolvePopoverMaxHeight(200, 900)).toBe(678)
  })

  it('keeps a usable minimum on short viewports', () => {
    expect(resolvePopoverMaxHeight(500, 600)).toBe(320)
  })
})
