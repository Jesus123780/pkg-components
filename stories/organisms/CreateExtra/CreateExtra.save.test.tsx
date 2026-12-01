import { isExtraSaveConfirmed } from './save'

describe('isExtraSaveConfirmed', () => {
  it('accepts explicit and mutation successes', () => {
    expect(isExtraSaveConfirmed(true)).toBe(true)
    expect(isExtraSaveConfirmed({ success: true })).toBe(true)
    expect(isExtraSaveConfirmed({ data: { updateMultipleExtProduct: { success: true } } })).toBe(true)
  })

  it('keeps the modal open on validation or backend errors', () => {
    expect(isExtraSaveConfirmed(undefined)).toBe(false)
    expect(isExtraSaveConfirmed(null)).toBe(false)
    expect(isExtraSaveConfirmed(false)).toBe(false)
    expect(isExtraSaveConfirmed({ success: false })).toBe(false)
    expect(isExtraSaveConfirmed({ data: { updateMultipleExtProduct: { success: false } } })).toBe(false)
    expect(isExtraSaveConfirmed({ data: { updateMultipleExtProduct: null } })).toBe(false)
  })
})
