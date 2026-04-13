import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { setupServer } from 'msw/node'
import { handlers } from '@/mocks/handlers'
import { users, passwords, projects, tasks, saveDb } from '@/mocks/data'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterAll(() => server.close())

// Reset in-memory arrays between tests
beforeEach(() => {
  users.length = 0
  users.push({
    id: 'seed-user-id',
    name: 'Seed User',
    email: 'seed@example.com',
  })
  passwords.clear()
  passwords.set('seed@example.com', 'password123')
  projects.length = 0
  tasks.length = 0
  localStorage.clear()
})

async function loginAndGetToken(): Promise<string> {
  const res = await fetch('http://localhost:4000/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'seed@example.com', password: 'password123' }),
  })
  const data = await res.json()
  return data.token
}

describe('MSW Handlers', () => {
  describe('POST /auth/register', () => {
    it('should create a new user', async () => {
      const res = await fetch('http://localhost:4000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'New User',
          email: 'new@example.com',
          password: 'password123',
        }),
      })

      expect(res.status).toBe(201)
      const data = await res.json()
      expect(data.user.name).toBe('New User')
      expect(data.user.email).toBe('new@example.com')
      expect(data.token).toBeTruthy()
    })

    it('should reject duplicate email', async () => {
      const res = await fetch('http://localhost:4000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Dup User',
          email: 'seed@example.com',
          password: 'password123',
        }),
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.fields.email).toBe('already exists')
    })

    it('should validate required fields', async () => {
      const res = await fetch('http://localhost:4000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.fields.name).toBe('is required')
      expect(data.fields.email).toBe('is required')
    })

    it('should require password of at least 6 chars', async () => {
      const res = await fetch('http://localhost:4000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test',
          email: 'test@x.com',
          password: '123',
        }),
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.fields.password).toContain('6')
    })
  })

  describe('POST /auth/login', () => {
    it('should login with correct credentials', async () => {
      const res = await fetch('http://localhost:4000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'seed@example.com',
          password: 'password123',
        }),
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.user.email).toBe('seed@example.com')
      expect(data.token).toBeTruthy()
    })

    it('should reject wrong password', async () => {
      const res = await fetch('http://localhost:4000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'seed@example.com',
          password: 'wrongpassword',
        }),
      })

      expect(res.status).toBe(401)
    })

    it('should reject nonexistent email', async () => {
      const res = await fetch('http://localhost:4000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'nobody@example.com',
          password: 'password123',
        }),
      })

      expect(res.status).toBe(401)
    })
  })

  describe('GET /auth/me', () => {
    it('should return current user with valid token', async () => {
      const token = await loginAndGetToken()
      const res = await fetch('http://localhost:4000/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.user.email).toBe('seed@example.com')
    })

    it('should reject requests without token', async () => {
      const res = await fetch('http://localhost:4000/auth/me')
      expect(res.status).toBe(401)
    })
  })

  describe('GET /users', () => {
    it('should list all users', async () => {
      const token = await loginAndGetToken()
      const res = await fetch('http://localhost:4000/users', {
        headers: { Authorization: `Bearer ${token}` },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.users).toHaveLength(1)
      expect(data.users[0].email).toBe('seed@example.com')
    })
  })

  describe('Projects CRUD', () => {
    it('should create, read, update, and delete a project', async () => {
      const token = await loginAndGetToken()
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      }

      // Create
      const createRes = await fetch('http://localhost:4000/projects', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'My Project', description: 'desc' }),
      })
      expect(createRes.status).toBe(201)
      const project = await createRes.json()
      expect(project.name).toBe('My Project')

      // Read list
      const listRes = await fetch('http://localhost:4000/projects', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const listData = await listRes.json()
      expect(listData.projects).toHaveLength(1)

      // Read single
      const singleRes = await fetch(
        `http://localhost:4000/projects/${project.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const singleData = await singleRes.json()
      expect(singleData.name).toBe('My Project')
      expect(singleData.tasks).toEqual([])

      // Update
      const updateRes = await fetch(
        `http://localhost:4000/projects/${project.id}`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ name: 'Renamed' }),
        }
      )
      expect(updateRes.status).toBe(200)
      const updated = await updateRes.json()
      expect(updated.name).toBe('Renamed')

      // Delete
      const deleteRes = await fetch(
        `http://localhost:4000/projects/${project.id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      expect(deleteRes.status).toBe(204)

      // Verify deleted
      const afterDeleteRes = await fetch('http://localhost:4000/projects', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const afterDeleteData = await afterDeleteRes.json()
      expect(afterDeleteData.projects).toHaveLength(0)
    })

    it('should prevent non-owner from updating', async () => {
      // Create a project with seed user
      const token = await loginAndGetToken()

      const createRes = await fetch('http://localhost:4000/projects', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Owned Project' }),
      })
      const project = await createRes.json()

      // Register a different user
      const regRes = await fetch('http://localhost:4000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Other',
          email: 'other@example.com',
          password: 'password123',
        }),
      })
      const regData = await regRes.json()
      const otherToken = regData.token

      // Other user tries to update
      const updateRes = await fetch(
        `http://localhost:4000/projects/${project.id}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${otherToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: 'Hijacked' }),
        }
      )
      expect(updateRes.status).toBe(403)
    })
  })

  describe('Tasks CRUD', () => {
    it('should create, update, and delete a task', async () => {
      const token = await loginAndGetToken()
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      }

      // Create project first
      const projRes = await fetch('http://localhost:4000/projects', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Task Project' }),
      })
      const project = await projRes.json()

      // Create task
      const createRes = await fetch(
        `http://localhost:4000/projects/${project.id}/tasks`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            title: 'Test Task',
            priority: 'high',
            assignee_id: 'seed-user-id',
          }),
        }
      )
      expect(createRes.status).toBe(201)
      const task = await createRes.json()
      expect(task.title).toBe('Test Task')
      expect(task.status).toBe('todo')
      expect(task.assignee_id).toBe('seed-user-id')

      // Update task
      const updateRes = await fetch(
        `http://localhost:4000/tasks/${task.id}`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ status: 'in_progress', assignee_id: null }),
        }
      )
      expect(updateRes.status).toBe(200)
      const updated = await updateRes.json()
      expect(updated.status).toBe('in_progress')
      expect(updated.assignee_id).toBeNull()

      // Delete task
      const deleteRes = await fetch(
        `http://localhost:4000/tasks/${task.id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      expect(deleteRes.status).toBe(204)
    })

    it('should filter tasks by status', async () => {
      const token = await loginAndGetToken()
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      }

      // Create project + tasks
      const projRes = await fetch('http://localhost:4000/projects', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Filter Project' }),
      })
      const project = await projRes.json()

      await fetch(`http://localhost:4000/projects/${project.id}/tasks`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Task A', priority: 'low' }),
      })
      const task2Res = await fetch(
        `http://localhost:4000/projects/${project.id}/tasks`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ title: 'Task B', priority: 'high' }),
        }
      )
      const task2 = await task2Res.json()

      // Move Task B to in_progress
      await fetch(`http://localhost:4000/tasks/${task2.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: 'in_progress' }),
      })

      // Filter by todo
      const todoRes = await fetch(
        `http://localhost:4000/projects/${project.id}/tasks?status=todo`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const todoData = await todoRes.json()
      expect(todoData.tasks).toHaveLength(1)
      expect(todoData.tasks[0].title).toBe('Task A')

      // Filter by in_progress
      const ipRes = await fetch(
        `http://localhost:4000/projects/${project.id}/tasks?status=in_progress`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const ipData = await ipRes.json()
      expect(ipData.tasks).toHaveLength(1)
      expect(ipData.tasks[0].title).toBe('Task B')
    })

    it('should delete tasks when project is deleted', async () => {
      const token = await loginAndGetToken()
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      }

      const projRes = await fetch('http://localhost:4000/projects', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Doomed Project' }),
      })
      const project = await projRes.json()

      await fetch(`http://localhost:4000/projects/${project.id}/tasks`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'Doomed Task', priority: 'low' }),
      })

      expect(tasks).toHaveLength(1)

      await fetch(`http://localhost:4000/projects/${project.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      expect(tasks).toHaveLength(0)
    })
  })

  describe('Persistence', () => {
    it('should save and restore data via localStorage', async () => {
      const token = await loginAndGetToken()

      await fetch('http://localhost:4000/projects', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Persisted Project' }),
      })

      // Verify data is in localStorage
      const raw = localStorage.getItem('msw_mock_db')
      expect(raw).toBeTruthy()
      const db = JSON.parse(raw!)
      expect(db.projects).toHaveLength(1)
      expect(db.projects[0].name).toBe('Persisted Project')
    })
  })
})
