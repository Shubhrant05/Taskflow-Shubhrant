import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { ProjectsPage } from '@/pages/projects'
import { renderWithProviders } from '@/test/render'
import { useProjectStore } from '@/stores/project-store'
import { useAuthStore } from '@/stores/auth-store'
import { server, seedAuth, testUser, mockToken } from '@/test/helpers'
import { http, HttpResponse } from 'msw'

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'bypass' })
  seedAuth()
  useAuthStore.setState({ user: testUser, token: mockToken, isHydrating: false })
})
afterEach(() => {
  server.resetHandlers()
  useProjectStore.setState({
    projects: [],
    currentProject: null,
    isLoading: false,
    error: null,
  })
})
afterAll(() => server.close())

describe('ProjectsPage', () => {
  it('should render page heading', async () => {
    renderWithProviders(<ProjectsPage />)

    expect(screen.getByText('Projects')).toBeInTheDocument()
    expect(screen.getByText('Manage your projects and tasks')).toBeInTheDocument()
  })

  it('should show loading state', () => {
    server.use(
      http.get('http://localhost:4000/projects', async () => {
        // Long delay to keep loading
        await new Promise(() => {})
        return HttpResponse.json({ projects: [] })
      })
    )

    renderWithProviders(<ProjectsPage />)

    expect(screen.getByText('Loading projects...')).toBeInTheDocument()
  })

  it('should render projects after loading', async () => {
    renderWithProviders(<ProjectsPage />)

    await waitFor(() => {
      expect(screen.getByText('Test Project')).toBeInTheDocument()
    })
  })

  it('should show empty state when no projects', async () => {
    server.use(
      http.get('http://localhost:4000/projects', () => {
        return HttpResponse.json({ projects: [] })
      })
    )

    renderWithProviders(<ProjectsPage />)

    await waitFor(() => {
      expect(screen.getByText('No projects yet')).toBeInTheDocument()
    })
  })

  it('should show error state on API failure', async () => {
    server.use(
      http.get('http://localhost:4000/projects', () => {
        return HttpResponse.json({ error: 'server error' }, { status: 500 })
      })
    )

    renderWithProviders(<ProjectsPage />)

    await waitFor(() => {
      expect(screen.getByText(/server error/)).toBeInTheDocument()
    })
  })

  it('should have New Project button', () => {
    renderWithProviders(<ProjectsPage />)
    expect(screen.getByRole('button', { name: /new project/i })).toBeInTheDocument()
  })
})
