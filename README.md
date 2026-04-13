# TaskFlow — Frontend

A minimal but complete task management system built as a single-page React application. Users can register, log in, create projects, and manage tasks within those projects.

## Overview

**Tech Stack:**
- **React 19** with **TypeScript** — UI framework
- **Vite** — Build tooling and dev server
- **Tailwind CSS v4** — Utility-first styling
- **shadcn/ui** (Radix primitives + CVA) — Component library
- **Zustand** — Lightweight state management
- **React Router v7** — Client-side routing
- **MSW (Mock Service Worker)** — API mocking at the network level
- **date-fns** — Date formatting
- **Lucide React** — Icons

## Architecture Decisions

### Why MSW over json-server?

MSW intercepts requests at the service worker level, meaning the app code makes real `fetch()` calls to `http://localhost:4000/...` — the same calls it would make against a real backend. When a real API is ready, you simply remove the MSW setup; no client code changes needed. This also let me implement proper auth validation, structured error responses, and stateful mutations in the mocks.

### Why Zustand over Context/Redux?

Zustand gives us global state with zero boilerplate — no providers, no wrappers, no action creators. Each store (auth, projects, tasks, theme) is a standalone module with its own actions. The task store reaches into the project store for optimistic updates via `useProjectStore.getState()`, keeping cross-store dependencies explicit.

### Optimistic UI

Task status changes apply immediately to the UI. If the API call fails, the previous state is restored. This keeps interactions feeling instant while preserving data integrity.

### Component Structure

- `src/components/ui/` — Low-level UI primitives (Button, Input, Dialog, etc.) built on Radix + CVA — the shadcn/ui pattern
- `src/components/` — App-level composed components (Navbar, TaskCard, dialogs)
- `src/pages/` — Route-level page components
- `src/stores/` — Zustand stores for auth, projects, tasks, theme
- `src/mocks/` — MSW handlers and seed data
- `src/lib/` — API client and utilities
- `src/types/` — TypeScript type definitions

### Tradeoffs

- **No real backend** — All data lives in-memory via MSW. Refreshing the page resets mock data (auth persists via localStorage).
- **No drag-and-drop** — Kept the board view simple with status columns; DnD would add complexity without core value for the demo.
- **No real JWT validation** — The mock JWT is base64-encoded JSON with a fake signature. Sufficient for demonstrating the auth flow.

## Running Locally

### Prerequisites
- **Docker** (for containerized deployment) or **Node.js 20+** (for local dev)

### With Docker

```bash
git clone https://github.com/Shubhrant05/taskflow-shubhrant.git
cd taskflow-shubhrant
cp .env.example .env
docker compose up --build
# App available at http://localhost:3000
```

### Without Docker (development)

```bash
git clone https://github.com/Shubhrant05/taskflow-shubhrant.git
cd taskflow-shubhrant/frontend
npm install
npm run dev
# App available at http://localhost:3000
```

## Test Credentials

The seed data includes a pre-registered user:

```
Email:    test@example.com
Password: password123
```

You can also register a new account through the UI.

## Seed Data

On startup, MSW provides:
- **1 user** — Test User (test@example.com)
- **1 project** — "Website Redesign"
- **3 tasks** with different statuses:
  - "Design homepage mockup" (in_progress, high priority)
  - "Set up CI/CD pipeline" (todo, medium priority)
  - "Write API documentation" (done, low priority)

## API Reference

The frontend is built against the mock API spec from the assignment. All endpoints are mocked via MSW.

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register with name, email, password → returns JWT + user |
| POST | `/auth/login` | Login with email, password → returns JWT + user |

### Projects

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/projects` | List projects for current user |
| POST | `/projects` | Create a new project |
| GET | `/projects/:id` | Get project with its tasks |
| PATCH | `/projects/:id` | Update project (owner only) |
| DELETE | `/projects/:id` | Delete project and tasks (owner only) |

### Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/projects/:id/tasks` | List tasks with optional `?status=` and `?assignee=` filters |
| POST | `/projects/:id/tasks` | Create a task |
| PATCH | `/tasks/:id` | Update task fields |
| DELETE | `/tasks/:id` | Delete a task |

### Error Responses

```json
// 400 - Validation error
{ "error": "validation failed", "fields": { "email": "is required" } }

// 401 - Unauthenticated
{ "error": "unauthorized" }

// 403 - Forbidden
{ "error": "forbidden" }

// 404 - Not found
{ "error": "not found" }
```

## Features

- **Authentication** — Login/register with form validation and JWT storage
- **Protected routes** — Redirects to `/login` when unauthenticated
- **Auth persistence** — Token and user data survive page refreshes
- **Projects CRUD** — Create, view, edit, and delete projects
- **Tasks CRUD** — Create, edit, delete tasks with status, priority, and due date
- **Optimistic updates** — Task status toggle updates instantly, reverts on error
- **List & Board views** — Toggle between flat list and Kanban-style columns
- **Status & assignee filtering** — Filter tasks by status (todo, in progress, done) and by assignee
- **Dark mode** — Persisted theme toggle (bonus)
- **Responsive design** — Works at 375px (mobile) and 1280px+ (desktop)
- **Loading states** — Spinner indicators during data fetching
- **Error states** — Visible error messages with retry actions
- **Empty states** — Meaningful messaging when no data exists

## What I'd Do With More Time

1. **Drag-and-drop** — Use `@dnd-kit` for reordering tasks and moving between status columns
2. **Toast notifications** — Add success/error toasts for mutations using Radix Toast
3. **Search** — Full-text search across tasks
4. **Pagination** — For projects with many tasks
5. **E2E tests** — Playwright tests covering auth flow and CRUD operations
6. **More edge-case test coverage** — Additional unit tests for error boundary scenarios, concurrent updates, and form edge cases
7. **Accessibility audit** — Full keyboard navigation and screen reader testing
8. **Real-time updates** — WebSocket/SSE for collaborative editing
9. **Animations** — Page transitions and list enter/exit animations with Framer Motion
10. **Error boundaries** — React error boundaries for graceful crash recovery
