import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginPage } from '@/pages/login'
import { renderWithProviders } from '@/test/render'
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

describe('LoginPage', () => {
  it('should render login form', () => {
    renderWithProviders(<LoginPage />)

    expect(screen.getByText('Welcome back')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })

  it('should have link to register page', () => {
    renderWithProviders(<LoginPage />)

    expect(screen.getByText('Register')).toHaveAttribute('href', '/register')
  })

  it('should show validation errors for empty fields', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)

    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument()
    })
  })

  it('should login successfully with valid credentials', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().user).toEqual(testUser)
    })
  })

  it('should display API error on failed login', async () => {
    server.use(
      http.post('http://localhost:4000/auth/login', () => {
        return HttpResponse.json(
          { error: 'invalid email or password' },
          { status: 401 }
        )
      })
    )

    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Email'), 'wrong@email.com')
    await user.type(screen.getByLabelText('Password'), 'badpass')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(screen.getByText('invalid email or password')).toBeInTheDocument()
    })
  })

  it('should redirect to /projects if already logged in', () => {
    useAuthStore.setState({ user: testUser, token: mockToken })
    renderWithProviders(<LoginPage />)

    // LoginPage renders <Navigate to="/projects" replace /> when user exists
    // We just verify it doesn't render the form
    expect(screen.queryByText('Welcome back')).not.toBeInTheDocument()
  })
})
