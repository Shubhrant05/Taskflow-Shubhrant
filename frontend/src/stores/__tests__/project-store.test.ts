import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { useProjectStore } from '@/stores/project-store'
import { server, testProject, testProjectWithTasks, seedAuth } from '@/test/helpers'
import { http, HttpResponse } from 'msw'

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'bypass' })
  seedAuth()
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

describe('project-store', () => {
  describe('fetchProjects', () => {
    it('should load projects list', async () => {
      await useProjectStore.getState().fetchProjects()

      const state = useProjectStore.getState()
      expect(state.projects).toHaveLength(1)
      expect(state.projects[0].name).toBe('Test Project')
      expect(state.isLoading).toBe(false)
    })

    it('should set error on failure', async () => {
      server.use(
        http.get('http://localhost:4000/projects', () => {
          return HttpResponse.json({ error: 'server error' }, { status: 500 })
        })
      )

      await useProjectStore.getState().fetchProjects()

      expect(useProjectStore.getState().error).toBeTruthy()
      expect(useProjectStore.getState().isLoading).toBe(false)
    })
  })

  describe('fetchProject', () => {
    it('should load a single project with tasks', async () => {
      await useProjectStore.getState().fetchProject('test-project-id')

      const state = useProjectStore.getState()
      expect(state.currentProject).toBeTruthy()
      expect(state.currentProject!.name).toBe('Test Project')
      expect(state.currentProject!.tasks).toHaveLength(3)
    })

    it('should set error when project not found', async () => {
      server.use(
        http.get('http://localhost:4000/projects/:id', () => {
          return HttpResponse.json({ error: 'not found' }, { status: 404 })
        })
      )

      await useProjectStore.getState().fetchProject('nonexistent')

      expect(useProjectStore.getState().error).toBeTruthy()
      expect(useProjectStore.getState().currentProject).toBeNull()
    })
  })

  describe('createProject', () => {
    it('should add project to list', async () => {
      const project = await useProjectStore.getState().createProject({
        name: 'New Project',
        description: 'A new test project',
      })

      expect(project.name).toBe('Test Project')
      expect(useProjectStore.getState().projects).toHaveLength(1)
    })
  })

  describe('updateProject', () => {
    it('should update project in list', async () => {
      useProjectStore.setState({ projects: [testProject] })

      await useProjectStore
        .getState()
        .updateProject('test-project-id', { name: 'Updated Project' })

      const updated = useProjectStore
        .getState()
        .projects.find((p) => p.id === 'test-project-id')
      expect(updated?.name).toBe('Updated Project')
    })

    it('should update currentProject if active', async () => {
      useProjectStore.setState({
        projects: [testProject],
        currentProject: testProjectWithTasks,
      })

      await useProjectStore
        .getState()
        .updateProject('test-project-id', { name: 'Updated Project' })

      expect(useProjectStore.getState().currentProject?.name).toBe('Updated Project')
    })
  })

  describe('deleteProject', () => {
    it('should remove project from list', async () => {
      useProjectStore.setState({ projects: [testProject] })

      await useProjectStore.getState().deleteProject('test-project-id')

      expect(useProjectStore.getState().projects).toHaveLength(0)
    })

    it('should clear currentProject if deleted', async () => {
      useProjectStore.setState({
        projects: [testProject],
        currentProject: testProjectWithTasks,
      })

      await useProjectStore.getState().deleteProject('test-project-id')

      expect(useProjectStore.getState().currentProject).toBeNull()
    })
  })

  describe('clearCurrentProject', () => {
    it('should set currentProject to null', () => {
      useProjectStore.setState({ currentProject: testProjectWithTasks })
      useProjectStore.getState().clearCurrentProject()
      expect(useProjectStore.getState().currentProject).toBeNull()
    })
  })
})
