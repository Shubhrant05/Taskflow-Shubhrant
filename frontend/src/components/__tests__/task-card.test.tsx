import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TaskCard } from '@/components/task-card'
import { renderWithProviders } from '@/test/render'
import type { Task, User } from '@/types'

const mockTask: Task = {
  id: 'task-1',
  title: 'Test Task',
  description: 'A test task description',
  status: 'todo',
  priority: 'high',
  project_id: 'proj-1',
  assignee_id: 'user-1',
  due_date: '2026-04-15',
  created_at: '2026-04-01T00:00:00Z',
  updated_at: '2026-04-01T00:00:00Z',
}

const mockUsers: User[] = [
  { id: 'user-1', name: 'Alice', email: 'alice@example.com' },
  { id: 'user-2', name: 'Bob', email: 'bob@example.com' },
]

const mockOnEdit = vi.fn()

describe('TaskCard', () => {
  it('should render task title', () => {
    renderWithProviders(
      <TaskCard task={mockTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.getByText('Test Task')).toBeInTheDocument()
  })

  it('should render task description', () => {
    renderWithProviders(
      <TaskCard task={mockTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.getByText('A test task description')).toBeInTheDocument()
  })

  it('should render priority badge', () => {
    renderWithProviders(
      <TaskCard task={mockTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.getByText('High')).toBeInTheDocument()
  })

  it('should render assignee name', () => {
    renderWithProviders(
      <TaskCard task={mockTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.getByText('Alice')).toBeInTheDocument()
  })

  it('should not render assignee when not assigned', () => {
    const unassigned = { ...mockTask, assignee_id: null }
    renderWithProviders(
      <TaskCard task={unassigned} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.queryByText('Alice')).not.toBeInTheDocument()
    expect(screen.queryByText('Bob')).not.toBeInTheDocument()
  })

  it('should render due date', () => {
    renderWithProviders(
      <TaskCard task={mockTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.getByText('Apr 15')).toBeInTheDocument()
  })

  it('should not render due date when null', () => {
    const noDue = { ...mockTask, due_date: null }
    renderWithProviders(
      <TaskCard task={noDue} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.queryByText('Apr 15')).not.toBeInTheDocument()
  })

  it('should show strikethrough for done tasks', () => {
    const doneTask = { ...mockTask, status: 'done' as const }
    renderWithProviders(
      <TaskCard task={doneTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    const title = screen.getByText('Test Task')
    expect(title.className).toContain('line-through')
  })

  it('should render different priority variants', () => {
    const lowTask = { ...mockTask, priority: 'low' as const }
    renderWithProviders(
      <TaskCard task={lowTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    expect(screen.getByText('Low')).toBeInTheDocument()
  })

  it('should render status toggle button', () => {
    renderWithProviders(
      <TaskCard task={mockTask} onEdit={mockOnEdit} users={mockUsers} />
    )
    const statusBtn = screen.getByTitle('Move to In Progress')
    expect(statusBtn).toBeInTheDocument()
  })
})
