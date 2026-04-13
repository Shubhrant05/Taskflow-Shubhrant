import { http, HttpResponse, delay } from 'msw'
import { users, passwords, projects, tasks, saveDb } from './data'
import type { User, Project, Task } from '@/types'

function generateId(): string {
  return crypto.randomUUID()
}

function generateToken(user: User): string {
  // Simple mock JWT - base64 encoded JSON
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(
    JSON.stringify({
      user_id: user.id,
      email: user.email,
      exp: Math.floor(Date.now() / 1000) + 86400,
    })
  )
  return `${header}.${payload}.mock-signature`
}

function extractUserId(authHeader: string | null): string | null {
  if (!authHeader?.startsWith('Bearer ')) return null
  try {
    const parts = authHeader.split('.')
    const payload = JSON.parse(atob(parts[1]))
    return payload.user_id ?? null
  } catch {
    return null
  }
}

function requireAuth(
  request: Request
): { userId: string } | ReturnType<typeof HttpResponse.json> {
  const auth = request.headers.get('Authorization')
  const userId = extractUserId(auth)
  if (!userId) {
    return HttpResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  return { userId }
}

export const handlers = [
  // ── Auth ─────────────────────────────────────────
  http.post('http://localhost:4000/auth/register', async ({ request }) => {
    await delay(300)
    const body = (await request.json()) as {
      name?: string
      email?: string
      password?: string
    }

    const fields: Record<string, string> = {}
    if (!body.name?.trim()) fields.name = 'is required'
    if (!body.email?.trim()) fields.email = 'is required'
    if (!body.password || body.password.length < 6)
      fields.password = 'must be at least 6 characters'

    if (Object.keys(fields).length > 0) {
      return HttpResponse.json(
        { error: 'validation failed', fields },
        { status: 400 }
      )
    }

    if (passwords.has(body.email!)) {
      return HttpResponse.json(
        { error: 'validation failed', fields: { email: 'already exists' } },
        { status: 400 }
      )
    }

    const user: User = {
      id: generateId(),
      name: body.name!.trim(),
      email: body.email!.trim(),
    }

    users.push(user)
    passwords.set(user.email, body.password!)
    saveDb()

    return HttpResponse.json(
      { token: generateToken(user), user },
      { status: 201 }
    )
  }),

  http.post('http://localhost:4000/auth/login', async ({ request }) => {
    await delay(300)
    const body = (await request.json()) as {
      email?: string
      password?: string
    }

    const fields: Record<string, string> = {}
    if (!body.email?.trim()) fields.email = 'is required'
    if (!body.password) fields.password = 'is required'

    if (Object.keys(fields).length > 0) {
      return HttpResponse.json(
        { error: 'validation failed', fields },
        { status: 400 }
      )
    }

    const storedPassword = passwords.get(body.email!)
    if (!storedPassword || storedPassword !== body.password) {
      return HttpResponse.json(
        { error: 'invalid email or password' },
        { status: 401 }
      )
    }

    const user = users.find((u) => u.email === body.email)!

    return HttpResponse.json({ token: generateToken(user), user })
  }),

  // GET /auth/me – validate token & return current user
  http.get('http://localhost:4000/auth/me', async ({ request }) => {
    await delay(100)
    const auth = requireAuth(request)
    if (auth instanceof HttpResponse) return auth
    const { userId } = auth

    const user = users.find((u) => u.id === userId)
    if (!user) {
      return HttpResponse.json({ error: 'user not found' }, { status: 401 })
    }

    return HttpResponse.json({ user })
  }),

  // GET /users – list all users (for assignment)
  http.get('http://localhost:4000/users', async ({ request }) => {
    await delay(100)
    const auth = requireAuth(request)
    if (auth instanceof HttpResponse) return auth

    return HttpResponse.json({
      users: users.map((u) => ({ id: u.id, name: u.name, email: u.email })),
    })
  }),

  // ── Projects ─────────────────────────────────────
  http.get('http://localhost:4000/projects', async ({ request }) => {
    await delay(200)
    const auth = requireAuth(request)
    if (auth instanceof HttpResponse) return auth
    const { userId } = auth

    const userProjects = projects.filter(
      (p) =>
        p.owner_id === userId ||
        tasks.some(
          (t) => t.project_id === p.id && t.assignee_id === userId
        )
    )

    return HttpResponse.json({ projects: userProjects })
  }),

  http.post('http://localhost:4000/projects', async ({ request }) => {
    await delay(300)
    const auth = requireAuth(request)
    if (auth instanceof HttpResponse) return auth
    const { userId } = auth

    const body = (await request.json()) as {
      name?: string
      description?: string
    }

    const fields: Record<string, string> = {}
    if (!body.name?.trim()) fields.name = 'is required'

    if (Object.keys(fields).length > 0) {
      return HttpResponse.json(
        { error: 'validation failed', fields },
        { status: 400 }
      )
    }

    const project: Project = {
      id: generateId(),
      name: body.name!.trim(),
      description: body.description?.trim() || undefined,
      owner_id: userId,
      created_at: new Date().toISOString(),
    }

    projects.push(project)
    saveDb()
    return HttpResponse.json(project, { status: 201 })
  }),

  http.get('http://localhost:4000/projects/:id', async ({ request, params }) => {
    await delay(200)
    const auth = requireAuth(request)
    if (auth instanceof HttpResponse) return auth

    const project = projects.find((p) => p.id === params.id)
    if (!project) {
      return HttpResponse.json({ error: 'not found' }, { status: 404 })
    }

    const projectTasks = tasks.filter((t) => t.project_id === project.id)

    return HttpResponse.json({ ...project, tasks: projectTasks })
  }),

  http.patch(
    'http://localhost:4000/projects/:id',
    async ({ request, params }) => {
      await delay(300)
      const auth = requireAuth(request)
      if (auth instanceof HttpResponse) return auth
      const { userId } = auth

      const idx = projects.findIndex((p) => p.id === params.id)
      if (idx === -1) {
        return HttpResponse.json({ error: 'not found' }, { status: 404 })
      }

      if (projects[idx].owner_id !== userId) {
        return HttpResponse.json({ error: 'forbidden' }, { status: 403 })
      }

      const body = (await request.json()) as {
        name?: string
        description?: string
      }

      if (body.name !== undefined) projects[idx].name = body.name.trim()
      if (body.description !== undefined)
        projects[idx].description = body.description.trim()

      saveDb()
      return HttpResponse.json(projects[idx])
    }
  ),

  http.delete(
    'http://localhost:4000/projects/:id',
    async ({ request, params }) => {
      await delay(300)
      const auth = requireAuth(request)
      if (auth instanceof HttpResponse) return auth
      const { userId } = auth

      const idx = projects.findIndex((p) => p.id === params.id)
      if (idx === -1) {
        return HttpResponse.json({ error: 'not found' }, { status: 404 })
      }

      if (projects[idx].owner_id !== userId) {
        return HttpResponse.json({ error: 'forbidden' }, { status: 403 })
      }

      // Remove associated tasks
      const projectId = projects[idx].id
      for (let i = tasks.length - 1; i >= 0; i--) {
        if (tasks[i].project_id === projectId) tasks.splice(i, 1)
      }

      projects.splice(idx, 1)
      saveDb()
      return new HttpResponse(null, { status: 204 })
    }
  ),

  // ── Tasks ────────────────────────────────────────
  http.get(
    'http://localhost:4000/projects/:id/tasks',
    async ({ request, params }) => {
      await delay(200)
      const auth = requireAuth(request)
      if (auth instanceof HttpResponse) return auth

      const project = projects.find((p) => p.id === params.id)
      if (!project) {
        return HttpResponse.json({ error: 'not found' }, { status: 404 })
      }

      const url = new URL(request.url)
      const statusFilter = url.searchParams.get('status')
      const assigneeFilter = url.searchParams.get('assignee')

      let filtered = tasks.filter((t) => t.project_id === params.id)

      if (statusFilter) {
        filtered = filtered.filter((t) => t.status === statusFilter)
      }
      if (assigneeFilter) {
        filtered = filtered.filter((t) => t.assignee_id === assigneeFilter)
      }

      return HttpResponse.json({ tasks: filtered })
    }
  ),

  http.post(
    'http://localhost:4000/projects/:id/tasks',
    async ({ request, params }) => {
      await delay(300)
      const auth = requireAuth(request)
      if (auth instanceof HttpResponse) return auth

      const project = projects.find((p) => p.id === params.id)
      if (!project) {
        return HttpResponse.json({ error: 'not found' }, { status: 404 })
      }

      const body = (await request.json()) as {
        title?: string
        description?: string
        priority?: string
        assignee_id?: string
        due_date?: string
      }

      const fields: Record<string, string> = {}
      if (!body.title?.trim()) fields.title = 'is required'

      if (Object.keys(fields).length > 0) {
        return HttpResponse.json(
          { error: 'validation failed', fields },
          { status: 400 }
        )
      }

      const now = new Date().toISOString()
      const task: Task = {
        id: generateId(),
        title: body.title!.trim(),
        description: body.description?.trim() || undefined,
        status: 'todo',
        priority: (body.priority as Task['priority']) || 'medium',
        project_id: params.id as string,
        assignee_id: body.assignee_id || null,
        due_date: body.due_date || null,
        created_at: now,
        updated_at: now,
      }

      tasks.push(task)
      saveDb()
      return HttpResponse.json(task, { status: 201 })
    }
  ),

  http.patch('http://localhost:4000/tasks/:id', async ({ request, params }) => {
    await delay(300)
    const auth = requireAuth(request)
    if (auth instanceof HttpResponse) return auth

    const idx = tasks.findIndex((t) => t.id === params.id)
    if (idx === -1) {
      return HttpResponse.json({ error: 'not found' }, { status: 404 })
    }

    const body = (await request.json()) as Record<string, unknown>
    const task = tasks[idx]

    if (body.title !== undefined) task.title = String(body.title).trim()
    if (body.description !== undefined)
      task.description = String(body.description).trim() || undefined
    if (body.status !== undefined) task.status = body.status as Task['status']
    if (body.priority !== undefined)
      task.priority = body.priority as Task['priority']
    if (body.assignee_id !== undefined)
      task.assignee_id = (body.assignee_id as string) || null
    if (body.due_date !== undefined)
      task.due_date = (body.due_date as string) || null

    task.updated_at = new Date().toISOString()

    saveDb()
    return HttpResponse.json(task)
  }),

  http.delete(
    'http://localhost:4000/tasks/:id',
    async ({ request, params }) => {
      await delay(300)
      const auth = requireAuth(request)
      if (auth instanceof HttpResponse) return auth

      const idx = tasks.findIndex((t) => t.id === params.id)
      if (idx === -1) {
        return HttpResponse.json({ error: 'not found' }, { status: 404 })
      }

      tasks.splice(idx, 1)
      saveDb()
      return new HttpResponse(null, { status: 204 })
    }
  ),
]
