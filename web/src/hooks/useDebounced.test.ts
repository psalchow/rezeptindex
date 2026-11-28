// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebounced } from './useDebounced'

describe('useDebounced', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('returns the initial value immediately', () => {
    const { result } = renderHook(() => useDebounced('a', 250))
    expect(result.current).toBe('a')
  })

  it('updates only after the delay and restarts on change', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounced(v, 250), { initialProps: { v: 'a' } })
    rerender({ v: 'b' })
    act(() => { vi.advanceTimersByTime(200) })
    expect(result.current).toBe('a')
    rerender({ v: 'c' })
    act(() => { vi.advanceTimersByTime(200) })
    expect(result.current).toBe('a')
    act(() => { vi.advanceTimersByTime(60) })
    expect(result.current).toBe('c')
  })
})
