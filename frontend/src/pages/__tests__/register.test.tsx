import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RegisterPage } from '@/pages/register'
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

describe('RegisterPage', () => {
  it('should render registration form', () => {
    renderWithProviders(<RegisterPage />)

    expect(screen.getByText('Create an account')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument()
  })

  it('should validate empty fields', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RegisterPage />)

    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument()
    })
  })

  it('should validate password mismatch', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RegisterPage />)

    await user.type(screen.getByLabelText('Name'), 'Test')
    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm Password'), 'differentpass')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
    })
  })

  it('should validate short password', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RegisterPage />)

    await user.type(screen.getByLabelText('Name'), 'Test')
    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), '123')
    await user.type(screen.getByLabelText('Confirm Password'), '123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(screen.getByText('Must be at least 6 characters')).toBeInTheDocument()
    })
  })

  it('should register successfully', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RegisterPage />)

    await user.type(screen.getByLabelText('Name'), 'New User')
    await user.type(screen.getByLabelText('Email'), 'new@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm Password'), 'password123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(useAuthStore.getState().user).toEqual(testUser)
    })
  })

  it('should show API error for duplicate email', async () => {
    server.use(
      http.post('http://localhost:4000/auth/register', () => {
        return HttpResponse.json(
          { error: 'validation failed', fields: { email: 'already exists' } },
          { status: 400 }
        )
      })
    )

    const user = userEvent.setup()
    renderWithProviders(<RegisterPage />)

    await user.type(screen.getByLabelText('Name'), 'Test')
    await user.type(screen.getByLabelText('Email'), 'existing@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm Password'), 'password123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(screen.getByText('already exists')).toBeInTheDocument()
    })
  })

  it('should redirect if already logged in', () => {
    useAuthStore.setState({ user: testUser, token: mockToken })
    renderWithProviders(<RegisterPage />)

    expect(screen.queryByText('Create an account')).not.toBeInTheDocument()
  })
})
