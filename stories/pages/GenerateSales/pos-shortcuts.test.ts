import { POS_SHORTCUTS, resolvePosShortcut, type ShortcutKeyEvent } from './pos-shortcuts'

const key = (value: string, extra: Partial<ShortcutKeyEvent> = {}): ShortcutKeyEvent => ({
  key: value, repeat: false, isComposing: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, defaultPrevented: false, ...extra
})

describe('resolvePosShortcut', () => {
  it('F2 busca, F4 cobra', () => {
    expect(resolvePosShortcut(key('F2'))).toBe('search')
    expect(resolvePosShortcut(key('F4'))).toBe('checkout')
  })

  it('Enter nunca es un atajo (lectores de código de barras)', () => {
    expect(resolvePosShortcut(key('Enter'))).toBeNull()
  })

  it.each([
    ['tecla mantenida', { repeat: true }],
    ['composición IME', { isComposing: true }],
    ['Ctrl', { ctrlKey: true }],
    ['Cmd', { metaKey: true }],
    ['Alt', { altKey: true }],
    ['Shift', { shiftKey: true }],
    ['ya atendido', { defaultPrevented: true }]
  ])('%s: se ignora', (_label, extra) => {
    expect(resolvePosShortcut(key('F4', extra))).toBeNull()
  })

  it('teclas reservadas por el navegador no se usan', () => {
    for (const reserved of ['F1', 'F3', 'F5', 'F6', 'F7', 'F11', 'F12']) {
      expect(Object.values(POS_SHORTCUTS)).not.toContain(reserved)
    }
  })

  it('asignación configurable', () => {
    expect(resolvePosShortcut(key('F9'), { search: 'F8', checkout: 'F9' })).toBe('checkout')
    expect(resolvePosShortcut(key('F4'), { search: 'F8', checkout: 'F9' })).toBeNull()
  })
})
