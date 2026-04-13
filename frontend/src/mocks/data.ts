import type { User, Project, Task } from '@/types'

export const SEED_PASSWORD = 'password123'

const SEED_USERS: User[] = [
  {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    name: 'Test User',
    email: 'test@example.com',
  },
]

const SEED_PASSWORDS: [string, string][] = [
  ['test@example.com', SEED_PASSWORD],
]

const SEED_PROJECTS: Project[] = [
  {
    id: 'p1a2b3c4-d5e6-7890-abcd-ef1234567890',
    name: 'Website Redesign',
    description: 'Q2 project to redesign our company website',
    owner_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    created_at: '2026-04-01T10:00:00Z',
  },
]

const SEED_TASKS: Task[] = [
  {
    id: 't1a2b3c4-0001-7890-abcd-ef1234567890',
    title: 'Design homepage mockup',
    description: 'Create wireframes and high-fidelity mockups for the new homepage',
    status: 'in_progress',
    priority: 'high',
    project_id: 'p1a2b3c4-d5e6-7890-abcd-ef1234567890',
    assignee_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    due_date: '2026-04-15',
    created_at: '2026-04-02T09:00:00Z',
    updated_at: '2026-04-05T14:30:00Z',
  },
  {
    id: 't1a2b3c4-0002-7890-abcd-ef1234567890',
    title: 'Set up CI/CD pipeline',
    description: 'Configure GitHub Actions for automated testing and deployment',
    status: 'todo',
    priority: 'medium',
    project_id: 'p1a2b3c4-d5e6-7890-abcd-ef1234567890',
    assignee_id: null,
    due_date: '2026-04-20',
    created_at: '2026-04-02T10:00:00Z',
    updated_at: '2026-04-02T10:00:00Z',
  },
  {
    id: 't1a2b3c4-0003-7890-abcd-ef1234567890',
    title: 'Write API documentation',
    description: 'Document all REST endpoints with request/response examples',
    status: 'done',
    priority: 'low',
    project_id: 'p1a2b3c4-d5e6-7890-abcd-ef1234567890',
    assignee_id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    due_date: '2026-04-10',
    created_at: '2026-04-01T11:00:00Z',
    updated_at: '2026-04-08T16:00:00Z',
  },
]

// ── Persistence helpers ──────────────────────────

const STORAGE_KEY = 'msw_mock_db'

interface MockDb {
  users: User[]
  passwords: [string, string][]
  projects: Project[]
  tasks: Task[]
}

function loadDb(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb
      if (Array.isArray(parsed.users) && Array.isArray(parsed.passwords)) {
        return parsed
      }
    }
  } catch {
    // Corrupted data — fall through to seed
  }
  return {
    users: structuredClone(SEED_USERS),
    passwords: structuredClone(SEED_PASSWORDS),
    projects: structuredClone(SEED_PROJECTS),
    tasks: structuredClone(SEED_TASKS),
  }
}

const db = loadDb()

export const users: User[] = db.users
export const passwords: Map<string, string> = new Map(db.passwords)
export const projects: Project[] = db.projects
export const tasks: Task[] = db.tasks

export function saveDb(): void {
  const data: MockDb = {
    users,
    passwords: Array.from(passwords.entries()),
    projects,
    tasks,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage full or unavailable — silently ignore
  }
}
