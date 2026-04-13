import type { ApiError } from '@/types'

const BASE_URL = 'http://localhost:4000'

class ApiClient {
  private getToken(): string | null {
    return localStorage.getItem('token')
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken()
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })

    if (response.status === 204) {
      return undefined as T
    }

    const data = await response.json()

    if (!response.ok) {
      const error = data as ApiError
      throw new ApiClientError(
        error.error || 'Something went wrong',
        response.status,
        error.fields
      )
    }

    return data as T
  }

  get<T>(endpoint: string) {
    return this.request<T>(endpoint, { method: 'GET' })
  }

  post<T>(endpoint: string, body: unknown) {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  patch<T>(endpoint: string, body: unknown) {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  }

  delete(endpoint: string) {
    return this.request<void>(endpoint, { method: 'DELETE' })
  }
}

export class ApiClientError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(
    message: string,
    status: number,
    fields?: Record<string, string>
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.fields = fields
  }
}

export const api = new ApiClient()
