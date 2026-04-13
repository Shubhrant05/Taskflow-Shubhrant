import { describe, it, expect, beforeAll, afterAll, afterEach, beforeEach } from 'vitest'
import { useAuthStore } from '@/stores/auth-store'
import { server, testUser, mockToken } from '@/test/helpers'
import { http, HttpResponse } from 'msw'

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }))
afterEach(() => {
  server.resetHandlers()
  useAuthStore.setState({
    user: null,
    token: null,
    isLoading: false,
    isHydrating: false,
    error: null,
    fieldErrors: null,
  })
})
afterAll(() => server.close())

describe('auth-store', () => {
  describe('login', () => {
    it('should set user and token on successful login', async () => {
      await useAuthStore.getState().login('test@example.com', 'password123')

      const state = useAuthStore.getState()
      expect(state.user).toEqual(testUser)
      expect(state.token).toBe(mockToken)
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
    })

    it('should persist token and user to localStorage', async () => {
      await useAuthStore.getState().login('test@example.com', 'password123')

      expect(localStorage.getItem('token')).toBe(mockToken)
      expect(JSON.parse(localStorage.getItem('user')!)).toEqual(testUser)
    })

    it('should set error on failed login', async () => {
      server.use(
        http.post('http://localhost:4000/auth/login', () => {
          return HttpResponse.json(
            { error: 'invalid email or password' },
            { status: 401 }
          )
        })
      )

      await expect(
        useAuthStore.getState().login('bad@email.com', 'wrong')
      ).rejects.toThrow()

      const state = useAuthStore.getState()
      expect(state.user).toBeNull()
      expect(state.error).toBe('invalid email or password')
      expect(state.isLoading).toBe(false)
    })

    it('should set field errors on validation failure', async () => {
      server.use(
        http.post('http://localhost:4000/auth/login', () => {
          return HttpResponse.json(
            { error: 'validation failed', fields: { email: 'is required' } },
            { status: 400 }
          )
        })
      )

      await expect(
        useAuthStore.getState().login('', '')
      ).rejects.toThrow()

      const state = useAuthStore.getState()
      expect(state.fieldErrors).toEqual({ email: 'is required' })
    })
  })

  describe('register', () => {
    it('should set user and token on successful registration', async () => {
      await useAuthStore.getState().register('Test User', 'test@example.com', 'password123')

      const state = useAuthStore.getState()
      expect(state.user).toEqual(testUser)
      expect(state.token).toBe(mockToken)
    })

    it('should handle duplicate email error', async () => {
      server.use(
        http.post('http://localhost:4000/auth/register', () => {
          return HttpResponse.json(
            { error: 'validation failed', fields: { email: 'already exists' } },
            { status: 400 }
          )
        })
      )

      await expect(
        useAuthStore.getState().register('Test', 'existing@email.com', 'password')
      ).rejects.toThrow()

      expect(useAuthStore.getState().fieldErrors).toEqual({ email: 'already exists' })
    })
  })

  describe('logout', () => {
    it('should clear user, token and localStorage', async () => {
      // First login
      await useAuthStore.getState().login('test@example.com', 'password123')
      expect(useAuthStore.getState().user).toBeTruthy()

      // Then logout
      useAuthStore.getState().logout()

      const state = useAuthStore.getState()
      expect(state.user).toBeNull()
      expect(state.token).toBeNull()
      expect(localStorage.getItem('token')).toBeNull()
      expect(localStorage.getItem('user')).toBeNull()
    })
  })

  describe('hydrate', () => {
    it('should restore user from localStorage and verify via /auth/me', async () => {
      localStorage.setItem('token', mockToken)
      localStorage.setItem('user', JSON.stringify(testUser))

      await useAuthStore.getState().hydrate()

      const state = useAuthStore.getState()
      expect(state.user).toEqual(testUser)
      expect(state.token).toBe(mockToken)
      expect(state.isHydrating).toBe(false)
    })

    it('should clear auth state if token is invalid', async () => {
      localStorage.setItem('token', 'invalid-token')
      localStorage.setItem('user', JSON.stringify(testUser))

      server.use(
        http.get('http://localhost:4000/auth/me', () => {
          return HttpResponse.json({ error: 'unauthorized' }, { status: 401 })
        })
      )

      await useAuthStore.getState().hydrate()

      const state = useAuthStore.getState()
      expect(state.user).toBeNull()
      expect(state.token).toBeNull()
      expect(state.isHydrating).toBe(false)
      expect(localStorage.getItem('token')).toBeNull()
    })

    it('should handle missing localStorage gracefully', async () => {
      await useAuthStore.getState().hydrate()

      const state = useAuthStore.getState()
      expect(state.user).toBeNull()
      expect(state.isHydrating).toBe(false)
    })

    it('should handle corrupted user JSON', async () => {
      localStorage.setItem('token', mockToken)
      localStorage.setItem('user', 'not valid json')

      await useAuthStore.getState().hydrate()

      expect(useAuthStore.getState().user).toBeNull()
      expect(localStorage.getItem('token')).toBeNull()
    })
  })

  describe('clearError', () => {
    it('should clear error and fieldErrors', async () => {
      useAuthStore.setState({ error: 'some error', fieldErrors: { email: 'bad' } })
      useAuthStore.getState().clearError()

      const state = useAuthStore.getState()
      expect(state.error).toBeNull()
      expect(state.fieldErrors).toBeNull()
    })
  })
})
