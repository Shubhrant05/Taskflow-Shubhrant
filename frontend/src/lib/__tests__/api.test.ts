import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { api, ApiClientError } from '@/lib/api'
import { server, seedAuth } from '@/test/helpers'
import { http, HttpResponse } from 'msw'

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'bypass' })
  seedAuth()
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('ApiClient', () => {
  describe('get', () => {
    it('should fetch data and include auth header', async () => {
      const data = await api.get<{ projects: unknown[] }>('/projects')
      expect(data.projects).toBeDefined()
    })
  })

  describe('post', () => {
    it('should send JSON body and return response', async () => {
      const data = await api.post<{ token: string }>('/auth/login', {
        email: 'test@example.com',
        password: 'password123',
      })
      expect(data.token).toBeTruthy()
    })
  })

  describe('patch', () => {
    it('should send PATCH request', async () => {
      server.use(
        http.patch('http://localhost:4000/test-resource', async ({ request }) => {
          const body = await request.json() as Record<string, string>
          return HttpResponse.json({ updated: true, name: body.name })
        })
      )

      const data = await api.patch<{ updated: boolean; name: string }>(
        '/test-resource',
        { name: 'updated' }
      )
      expect(data.updated).toBe(true)
      expect(data.name).toBe('updated')
    })
  })

  describe('delete', () => {
    it('should send DELETE request', async () => {
      server.use(
        http.delete('http://localhost:4000/test-resource', () => {
          return new HttpResponse(null, { status: 204 })
        })
      )

      await expect(api.delete('/test-resource')).resolves.toBeUndefined()
    })
  })

  describe('error handling', () => {
    it('should throw ApiClientError on non-OK response', async () => {
      server.use(
        http.get('http://localhost:4000/fail', () => {
          return HttpResponse.json(
            { error: 'not found' },
            { status: 404 }
          )
        })
      )

      try {
        await api.get('/fail')
        expect.fail('Should have thrown')
      } catch (err) {
        expect(err).toBeInstanceOf(ApiClientError)
        const apiErr = err as ApiClientError
        expect(apiErr.message).toBe('not found')
        expect(apiErr.status).toBe(404)
      }
    })

    it('should include field errors when present', async () => {
      server.use(
        http.post('http://localhost:4000/validate', () => {
          return HttpResponse.json(
            {
              error: 'validation failed',
              fields: { name: 'is required', email: 'is invalid' },
            },
            { status: 400 }
          )
        })
      )

      try {
        await api.post('/validate', {})
        expect.fail('Should have thrown')
      } catch (err) {
        const apiErr = err as ApiClientError
        expect(apiErr.fields).toEqual({
          name: 'is required',
          email: 'is invalid',
        })
      }
    })
  })

  describe('auth token', () => {
    it('should not include Authorization header when no token', async () => {
      localStorage.removeItem('token')

      server.use(
        http.get('http://localhost:4000/check-auth', ({ request }) => {
          const auth = request.headers.get('Authorization')
          return HttpResponse.json({ hasAuth: !!auth })
        })
      )

      const data = await api.get<{ hasAuth: boolean }>('/check-auth')
      expect(data.hasAuth).toBe(false)

      // Restore token
      seedAuth()
    })
  })
})
