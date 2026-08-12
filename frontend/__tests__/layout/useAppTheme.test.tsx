import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useAppTheme } from '@/components/layout/useAppTheme'

describe('useAppTheme', () => {
  beforeEach(() => localStorage.clear())

  it('defaults to light', () => {
    const { result } = renderHook(() => useAppTheme())
    expect(result.current.theme).toBe('light')
  })

  it('toggles to dark and persists to localStorage', () => {
    const { result } = renderHook(() => useAppTheme())
    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('dark')
    expect(localStorage.getItem('mecaniko_theme')).toBe('dark')
    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('light')
    expect(localStorage.getItem('mecaniko_theme')).toBe('light')
  })

  it('restores the saved theme on mount', () => {
    localStorage.setItem('mecaniko_theme', 'dark')
    const { result } = renderHook(() => useAppTheme())
    expect(result.current.theme).toBe('dark')
  })
})
