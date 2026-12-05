import { act, renderHook } from '@testing-library/react'

import { useDebouncedValue } from './index'

describe('useDebouncedValue', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('conserva el valor inicial de inmediato', () => {
    const { result } = renderHook(({ value }) => useDebouncedValue(value, 300), { initialProps: { value: 'a' } })
    expect(result.current).toBe('a')
  })

  it('propaga solo el último valor tras el retardo (una sola emisión por ráfaga)', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), { initialProps: { value: 'a' } })

    rerender({ value: 'an' })
    act(() => { jest.advanceTimersByTime(100) })
    rerender({ value: 'ana' })
    act(() => { jest.advanceTimersByTime(100) })
    expect(result.current).toBe('a')

    act(() => { jest.advanceTimersByTime(300) })
    expect(result.current).toBe('ana')
  })
})
