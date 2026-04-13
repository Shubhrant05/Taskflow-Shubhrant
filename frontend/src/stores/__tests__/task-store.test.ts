import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { useTaskStore } from '@/stores/task-store'
import { useProjectStore } from '@/stores/project-store'
import { server, testProjectWithTasks, testTasks, seedAuth } from '@/test/helpers'
import { http, HttpResponse } from 'msw'

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'bypass' })
  seedAuth()
})
afterEach(() => {
  server.resetHandlers()
  useTaskStore.setState({ isLoading: false, error: null })
  useProjectStore.setState({
    projects: [],
    currentProject: null,
    isLoading: false,
    error: null,
  })
})
afterAll(() => server.close())

describe('task-store', () => {
  describe('createTask', () => {
    it('should add new task to current project', async () => {
      useProjectStore.setState({ currentProject: { ...testProjectWithTasks } })

      const task = await useTaskStore.getState().createTask('test-project-id', {
        title: 'New Task',
        priority: 'medium',
      })

      expect(task.id).toBe('new-task-id')
      expect(task.title).toBe('New Task')

      const updated = useProjectStore.getState().currentProject
      expect(updated!.tasks).toHaveLength(4)
    })
  })

  describe('updateTask', () => {
    it('should optimistically update task status', async () => {
      useProjectStore.setState({
        currentProject: {
          ...testProjectWithTasks,
          tasks: [...testTasks],
        },
      })

      await useTaskStore.getState().updateTask('task-1', { status: 'done' })

      const updated = useProjectStore.getState().currentProject
      const task = updated!.tasks.find((t) => t.id === 'task-1')
      expect(task!.status).toBe('done')
    })

    it('should revert on API error', async () => {
      useProjectStore.setState({
        currentProject: {
          ...testProjectWithTasks,
          tasks: [...testTasks],
        },
      })

      server.use(
        http.patch('http://localhost:4000/tasks/:id', () => {
          return HttpResponse.json({ error: 'server error' }, { status: 500 })
        })
      )

      await expect(
        useTaskStore.getState().updateTask('task-1', { status: 'done' })
      ).rejects.toThrow()

      const updated = useProjectStore.getState().currentProject
      const task = updated!.tasks.find((t) => t.id === 'task-1')
      expect(task!.status).toBe('todo') // reverted
    })

    it('should update assignee_id', async () => {
      useProjectStore.setState({
        currentProject: {
          ...testProjectWithTasks,
          tasks: [...testTasks],
        },
      })

      await useTaskStore.getState().updateTask('task-1', {
        assignee_id: 'other-user-id',
      })

      const updated = useProjectStore.getState().currentProject
      const task = updated!.tasks.find((t) => t.id === 'task-1')
      expect(task!.assignee_id).toBe('other-user-id')
    })
  })

  describe('deleteTask', () => {
    it('should remove task from current project', async () => {
      useProjectStore.setState({
        currentProject: {
          ...testProjectWithTasks,
          tasks: [...testTasks],
        },
      })

      await useTaskStore.getState().deleteTask('task-1')

      const updated = useProjectStore.getState().currentProject
      expect(updated!.tasks).toHaveLength(2)
      expect(updated!.tasks.find((t) => t.id === 'task-1')).toBeUndefined()
    })
  })
})
