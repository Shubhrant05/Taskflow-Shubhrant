import { create } from 'zustand'
import type { User } from '@/types'
import { api, ApiClientError } from '@/lib/api'

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  isHydrating: boolean
  error: string | null
  fieldErrors: Record<string, string> | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  hydrate: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  isHydrating: true,
  error: null,
  fieldErrors: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null, fieldErrors: null })
    try {
      const data = await api.post<{ token: string; user: User }>(
        '/auth/login',
        { email, password }
      )
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      set({ user: data.user, token: data.token, isLoading: false })
    } catch (err) {
      if (err instanceof ApiClientError) {
        set({
          error: err.message,
          fieldErrors: err.fields ?? null,
          isLoading: false,
        })
      } else {
        set({ error: 'An unexpected error occurred', isLoading: false })
      }
      throw err
    }
  },

  register: async (name, email, password) => {
    set({ isLoading: true, error: null, fieldErrors: null })
    try {
      const data = await api.post<{ token: string; user: User }>(
        '/auth/register',
        { name, email, password }
      )
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      set({ user: data.user, token: data.token, isLoading: false })
    } catch (err) {
      if (err instanceof ApiClientError) {
        set({
          error: err.message,
          fieldErrors: err.fields ?? null,
          isLoading: false,
        })
      } else {
        set({ error: 'An unexpected error occurred', isLoading: false })
      }
      throw err
    }
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ user: null, token: null })
  },

  hydrate: async () => {
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user')

    if (!token || !userStr) {
      set({ isHydrating: false })
      return
    }

    // Optimistically restore from localStorage first
    try {
      const cachedUser = JSON.parse(userStr) as User
      set({ user: cachedUser, token })
    } catch {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      set({ isHydrating: false })
      return
    }

    // Then verify the token is still valid against the mock backend
    try {
      const data = await api.get<{ user: User }>('/auth/me')
      set({ user: data.user, isHydrating: false })
    } catch {
      // Token invalid — clear auth state
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      set({ user: null, token: null, isHydrating: false })
    }
  },

  clearError: () => set({ error: null, fieldErrors: null }),
}))
