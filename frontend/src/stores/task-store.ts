import { create } from 'zustand'
import type { Task, CreateTaskPayload, UpdateTaskPayload } from '@/types'
import { api } from '@/lib/api'
import { useProjectStore } from './project-store'

interface TaskState {
  isLoading: boolean
  error: string | null
  createTask: (projectId: string, data: CreateTaskPayload) => Promise<Task>
  updateTask: (taskId: string, data: UpdateTaskPayload) => Promise<void>
  deleteTask: (taskId: string) => Promise<void>
  clearError: () => void
}

function updateProjectTasks(updater: (tasks: Task[]) => Task[]) {
  const projectStore = useProjectStore.getState()
  if (projectStore.currentProject) {
    const updated = {
      ...projectStore.currentProject,
      tasks: updater(projectStore.currentProject.tasks),
    }
    useProjectStore.setState({ currentProject: updated })
  }
}

export const useTaskStore = create<TaskState>((set) => ({
  isLoading: false,
  error: null,

  createTask: async (projectId, payload) => {
    set({ error: null })
    const task = await api.post<Task>(`/projects/${projectId}/tasks`, payload)
    updateProjectTasks((tasks) => [...tasks, task])
    return task
  },

  updateTask: async (taskId, payload) => {
    set({ error: null })

    // Optimistic update
    let previousTasks: Task[] = []
    const projectStore = useProjectStore.getState()
    if (projectStore.currentProject) {
      previousTasks = [...projectStore.currentProject.tasks]
      updateProjectTasks((tasks) =>
        tasks.map((t) => (t.id === taskId ? { ...t, ...payload } : t))
      )
    }

    try {
      const updated = await api.patch<Task>(`/tasks/${taskId}`, payload)
      updateProjectTasks((tasks) =>
        tasks.map((t) => (t.id === taskId ? updated : t))
      )
    } catch (err) {
      // Revert on error
      if (previousTasks.length > 0) {
        updateProjectTasks(() => previousTasks)
      }
      set({
        error: err instanceof Error ? err.message : 'Failed to update task',
      })
      throw err
    }
  },

  deleteTask: async (taskId) => {
    set({ error: null })
    await api.delete(`/tasks/${taskId}`)
    updateProjectTasks((tasks) => tasks.filter((t) => t.id !== taskId))
  },

  clearError: () => set({ error: null }),
}))
