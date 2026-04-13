import { describe, it, expect, beforeEach } from 'vitest'
import { useThemeStore } from '@/stores/theme-store'

describe('theme-store', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: 'light' })
    document.documentElement.classList.remove('dark')
    localStorage.removeItem('theme')
  })

  it('should default to light theme', () => {
    expect(useThemeStore.getState().theme).toBe('light')
  })

  it('should toggle to dark theme', () => {
    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().theme).toBe('dark')
  })

  it('should toggle back to light theme', () => {
    useThemeStore.getState().toggleTheme()
    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().theme).toBe('light')
  })

  it('should persist theme to localStorage', () => {
    useThemeStore.getState().toggleTheme()
    expect(localStorage.getItem('theme')).toBe('dark')
  })
})
