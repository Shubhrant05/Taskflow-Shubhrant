import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { User, Project, Task, ProjectWithTasks } from '@/types'

// ── Seed data for tests ─────────────────────────

export const testUser: User = {
  id: 'test-user-id',
  name: 'Test User',
  email: 'test@example.com',
}

export const otherUser: User = {
  id: 'other-user-id',
  name: 'Other User',
  email: 'other@example.com',
}

export const testProject: Project = {
  id: 'test-project-id',
  name: 'Test Project',
  description: 'A test project',
  owner_id: 'test-user-id',
  created_at: '2026-04-01T10:00:00Z',
}

export const testTasks: Task[] = [
  {
    id: 'task-1',
    title: 'First Task',
    description: 'Do something',
    status: 'todo',
    priority: 'high',
    project_id: 'test-project-id',
    assignee_id: 'test-user-id',
    due_date: '2026-04-15',
    created_at: '2026-04-02T09:00:00Z',
    updated_at: '2026-04-02T09:00:00Z',
  },
  {
    id: 'task-2',
    title: 'Second Task',
    description: null as unknown as string | undefined,
    status: 'in_progress',
    priority: 'medium',
    project_id: 'test-project-id',
    assignee_id: null,
    due_date: null,
    created_at: '2026-04-03T09:00:00Z',
    updated_at: '2026-04-03T09:00:00Z',
  },
  {
    id: 'task-3',
    title: 'Done Task',
    description: 'Completed work',
    status: 'done',
    priority: 'low',
    project_id: 'test-project-id',
    assignee_id: 'other-user-id',
    due_date: '2026-04-10',
    created_at: '2026-04-01T09:00:00Z',
    updated_at: '2026-04-08T09:00:00Z',
  },
]

export const testProjectWithTasks: ProjectWithTasks = {
  ...testProject,
  tasks: testTasks,
}

export const mockToken = 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyX2lkIjoidGVzdC11c2VyLWlkIn0.mock'

// ── Handler factories ───────────────────────────

export function createAuthHandlers() {
  return [
    http.post('http://localhost:4000/auth/register', async () => {
      return HttpResponse.json(
        { token: mockToken, user: testUser },
        { status: 201 }
      )
    }),
    http.post('http://localhost:4000/auth/login', async () => {
      return HttpResponse.json({ token: mockToken, user: testUser })
    }),
    http.get('http://localhost:4000/auth/me', async () => {
      return HttpResponse.json({ user: testUser })
    }),
  ]
}

export function createProjectHandlers() {
  return [
    http.get('http://localhost:4000/projects', async () => {
      return HttpResponse.json({ projects: [testProject] })
    }),
    http.get('http://localhost:4000/projects/:id', async () => {
      return HttpResponse.json(testProjectWithTasks)
    }),
    http.post('http://localhost:4000/projects', async () => {
      return HttpResponse.json(testProject, { status: 201 })
    }),
    http.patch('http://localhost:4000/projects/:id', async () => {
      return HttpResponse.json({ ...testProject, name: 'Updated Project' })
    }),
    http.delete('http://localhost:4000/projects/:id', async () => {
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}

export function createTaskHandlers() {
  return [
    http.post('http://localhost:4000/projects/:id/tasks', async () => {
      const newTask: Task = {
        id: 'new-task-id',
        title: 'New Task',
        status: 'todo',
        priority: 'medium',
        project_id: 'test-project-id',
        assignee_id: null,
        due_date: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      return HttpResponse.json(newTask, { status: 201 })
    }),
    http.patch('http://localhost:4000/tasks/:id', async ({ request }) => {
      const body = await request.json() as Record<string, unknown>
      return HttpResponse.json({
        ...testTasks[0],
        ...body,
        updated_at: new Date().toISOString(),
      })
    }),
    http.delete('http://localhost:4000/tasks/:id', async () => {
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}

export function createUserHandlers() {
  return [
    http.get('http://localhost:4000/users', async () => {
      return HttpResponse.json({ users: [testUser, otherUser] })
    }),
  ]
}

export function createAllHandlers() {
  return [
    ...createAuthHandlers(),
    ...createProjectHandlers(),
    ...createTaskHandlers(),
    ...createUserHandlers(),
  ]
}

// ── MSW Node Server ──────────────────────────────

export const server = setupServer(...createAllHandlers())

// ── Auth helper ──────────────────────────────────

export function seedAuth() {
  localStorage.setItem('token', mockToken)
  localStorage.setItem('user', JSON.stringify(testUser))
}
