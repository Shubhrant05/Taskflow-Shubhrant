import type { Task, TaskStatus, User } from '@/types'
import { useTaskStore } from '@/stores/task-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  UserIcon,
} from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

const statusConfig: Record<
  TaskStatus,
  { label: string; icon: typeof Circle; color: string }
> = {
  todo: { label: 'To Do', icon: Circle, color: 'text-muted-foreground' },
  in_progress: { label: 'In Progress', icon: Clock, color: 'text-blue-500' },
  done: { label: 'Done', icon: CheckCircle2, color: 'text-green-500' },
}

const priorityConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' }> = {
  low: { label: 'Low', variant: 'secondary' },
  medium: { label: 'Medium', variant: 'default' },
  high: { label: 'High', variant: 'destructive' },
}

const nextStatus: Record<TaskStatus, TaskStatus> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo',
}

interface TaskCardProps {
  task: Task
  onEdit: (task: Task)=> void
  users?: User[]
}

export function TaskCard({ task, onEdit, users = [] }: TaskCardProps) {
  const { updateTask, deleteTask } = useTaskStore()
  const StatusIcon = statusConfig[task.status].icon
  const statusInfo = statusConfig[task.status]
  const priorityInfo = priorityConfig[task.priority]
  const assignee = task.assignee_id
    ? users.find((u) => u.id === task.assignee_id)
    : null

  const handleStatusChange = async () => {
    try {
      await updateTask(task.id, { status: nextStatus[task.status] })
    } catch {
      // Error handled by store
    }
  }

  const handleDelete = async () => {
    try {
      await deleteTask(task.id)
    } catch {
      // Error handled by store
    }
  }

  return (
    <div className="group flex items-start gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors">
      <button
        onClick={handleStatusChange}
        className={cn('mt-0.5 shrink-0 transition-colors hover:scale-110', statusInfo.color)}
        title={`Move to ${statusConfig[nextStatus[task.status]].label}`}
      >
        <StatusIcon className="h-5 w-5" />
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p
              className={cn(
                'font-medium text-sm leading-tight',
                task.status === 'done' && 'line-through text-muted-foreground'
              )}
            >
              {task.title}
            </p>
            {task.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {task.description}
              </p>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(task)} className="cursor-pointer">
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleStatusChange} className="cursor-pointer">
                <ArrowRight className="mr-2 h-4 w-4" />
                Move to {statusConfig[nextStatus[task.status]].label}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleDelete}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant={priorityInfo.variant} className="text-[10px] px-1.5 py-0">
            {priorityInfo.label}
          </Badge>
          {assignee && (
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
              <UserIcon className="h-3 w-3" />
              {assignee.name}
            </span>
          )}
          {task.due_date && (
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {format(new Date(task.due_date), 'MMM d')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
