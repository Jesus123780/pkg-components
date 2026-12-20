import { reportPresetLabel } from './index'

describe('reportPresetLabel', () => {
  it('returns the label shown by the picker', () => {
    expect(reportPresetLabel('thisMonth')).toBe('Este mes')
    expect(reportPresetLabel('last3Months')).toBe('Últimos 3 meses')
  })

  it('falls back to "Personalizado" for an unknown key', () => {
    expect(reportPresetLabel('nope' as never)).toBe('Personalizado')
  })
})
