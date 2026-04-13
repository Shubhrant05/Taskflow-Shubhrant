import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProjectStore } from '@/stores/project-store'
import { useAuthStore } from '@/stores/auth-store'
import type { Task, TaskStatus, User } from '@/types'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LoadingSpinner } from '@/components/loading-spinner'
import { ErrorMessage } from '@/components/error-message'
import { EmptyState } from '@/components/empty-state'
import { TaskCard } from '@/components/task-card'
import { TaskDialog } from '@/components/task-dialog'
import {
  ArrowLeft,
  Plus,
  ListTodo,
  LayoutGrid,
  Pencil,
  Trash2,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ApiClientError } from '@/lib/api'
import { Loader2 } from 'lucide-react'

type ViewMode = 'list' | 'board'
type StatusFilter = 'all' | TaskStatus

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { currentProject, isLoading, error, fetchProject, updateProject, deleteProject, clearCurrentProject } =
    useProjectStore()
  const { user } = useAuthStore()

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [showTaskDialog, setShowTaskDialog] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [showEditProject, setShowEditProject] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [projectUsers, setProjectUsers] = useState<User[]>([])

  useEffect(() => {
    if (id) fetchProject(id)
    api
      .get<{ users: User[] }>('/users')
      .then((data) => setProjectUsers(data.users))
      .catch(() => {})
    return () => clearCurrentProject()
  }, [id, fetchProject, clearCurrentProject])

  const filteredTasks = useMemo(() => {
    if (!currentProject?.tasks) return []
    return currentProject.tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (assigneeFilter !== 'all') {
        if (assigneeFilter === 'unassigned') return !t.assignee_id
        if (t.assignee_id !== assigneeFilter) return false
      }
      return true
    })
  }, [currentProject?.tasks, statusFilter, assigneeFilter])

  const tasksByStatus = useMemo(() => {
    const groups: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      done: [],
    }
    if (!currentProject?.tasks) return groups
    for (const task of currentProject.tasks) {
      groups[task.status].push(task)
    }
    return groups
  }, [currentProject?.tasks])

  const handleEditTask = (task: Task) => {
    setEditingTask(task)
    setShowTaskDialog(true)
  }

  const handleTaskDialogClose = (open: boolean) => {
    setShowTaskDialog(open)
    if (!open) setEditingTask(null)
  }

  if (isLoading) return <LoadingSpinner message="Loading project..." />
  if (error)
    return <ErrorMessage message={error} onRetry={() => id && fetchProject(id)} />
  if (!currentProject) return <ErrorMessage message="Project not found" />

  const isOwner = currentProject.owner_id === user?.id

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => navigate('/projects')}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
              {currentProject.name}
            </h1>
            {currentProject.description && (
              <p className="text-sm text-muted-foreground line-clamp-1">
                {currentProject.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isOwner && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowEditProject(true)}
                title="Edit project"
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowDeleteConfirm(true)}
                title="Delete project"
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
          <Button className="flex-1 sm:flex-none" onClick={() => { setEditingTask(null); setShowTaskDialog(true) }}>
            <Plus className="mr-2 h-4 w-4" />
            Add Task
          </Button>
        </div>
      </div>

      {/* Filters & View Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusFilter)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tasks</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={assigneeFilter}
            onValueChange={setAssigneeFilter}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Filter assignee" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Assignees</SelectItem>
              <SelectItem value="unassigned">Unassigned</SelectItem>
              {projectUsers.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground">
            {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex items-center border rounded-md">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className="rounded-r-none"
          >
            <ListTodo className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'board' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('board')}
            className="rounded-l-none"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Task Content */}
      {currentProject.tasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-12 w-12" />}
          title="No tasks yet"
          description="Create your first task to get started."
          action={
            <Button onClick={() => setShowTaskDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Task
            </Button>
          }
        />
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          {filteredTasks.length === 0 ? (
            <EmptyState
              title="No matching tasks"
              description="Try a different filter."
            />
          ) : (
            filteredTasks.map((task) => (
              <TaskCard key={task.id} task={task} onEdit={handleEditTask} users={projectUsers} />
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(
            [
              { key: 'todo' as const, label: 'To Do', color: 'border-t-muted-foreground' },
              { key: 'in_progress' as const, label: 'In Progress', color: 'border-t-blue-500' },
              { key: 'done' as const, label: 'Done', color: 'border-t-green-500' },
            ] as const
          ).map(({ key, label, color }) => (
            <div key={key} className={`rounded-lg border border-t-4 ${color} p-3 space-y-2`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-sm">{label}</h3>
                <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">
                  {tasksByStatus[key].length}
                </span>
              </div>
              {tasksByStatus[key].length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">
                  No tasks
                </p>
              ) : (
                tasksByStatus[key].map((task) => (
                  <TaskCard key={task.id} task={task} onEdit={handleEditTask} users={projectUsers} />
                ))
              )}
            </div>
          ))}
        </div>
      )}

      {/* Task Dialog */}
      <TaskDialog
        open={showTaskDialog}
        onOpenChange={handleTaskDialogClose}
        projectId={currentProject.id}
        task={editingTask}
      />

      {/* Edit Project Dialog */}
      {isOwner && (
        <EditProjectDialog
          open={showEditProject}
          onOpenChange={setShowEditProject}
          project={currentProject}
          onSave={updateProject}
        />
      )}

      {/* Delete Confirmation */}
      {isOwner && (
        <DeleteProjectDialog
          open={showDeleteConfirm}
          onOpenChange={setShowDeleteConfirm}
          projectName={currentProject.name}
          onDelete={async () => {
            await deleteProject(currentProject.id)
            navigate('/projects')
          }}
        />
      )}
    </div>
  )
}

// ── Edit Project Dialog ────────────────────────

function EditProjectDialog({
  open,
  onOpenChange,
  project,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: { id: string; name: string; description?: string }
  onSave: (id: string, data: { name?: string; description?: string }) => Promise<void>
}) {
  const [name, setName] = useState(project.name)
  const [description, setDescription] = useState(project.description || '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(project.name)
    setDescription(project.description || '')
    setError(null)
  }, [project, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Name is required')
      return
    }
    setIsSaving(true)
    try {
      await onSave(project.id, {
        name: name.trim(),
        description: description.trim(),
      })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update project')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Project</DialogTitle>
          <DialogDescription>Update the project details.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Delete Confirmation ────────────────────────

function DeleteProjectDialog({
  open,
  onOpenChange,
  projectName,
  onDelete,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectName: string
  onDelete: () => Promise<void>
}) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await onDelete()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Project</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete <strong>{projectName}</strong>? This
            will also delete all its tasks. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
