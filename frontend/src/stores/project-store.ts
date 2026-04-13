import { create } from 'zustand'
import type {
  Project,
  ProjectWithTasks,
  CreateProjectPayload,
  UpdateProjectPayload,
} from '@/types'
import { api } from '@/lib/api'

interface ProjectState {
  projects: Project[]
  currentProject: ProjectWithTasks | null
  isLoading: boolean
  error: string | null
  fetchProjects: () => Promise<void>
  fetchProject: (id: string) => Promise<void>
  createProject: (data: CreateProjectPayload) => Promise<Project>
  updateProject: (id: string, data: UpdateProjectPayload) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  clearCurrentProject: () => void
  clearError: () => void
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  error: null,

  fetchProjects: async () => {
    set({ isLoading: true, error: null })
    try {
      const data = await api.get<{ projects: Project[] }>('/projects')
      set({ projects: data.projects, isLoading: false })
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load projects',
        isLoading: false,
      })
    }
  },

  fetchProject: async (id) => {
    set({ isLoading: true, error: null })
    try {
      const data = await api.get<ProjectWithTasks>(`/projects/${id}`)
      set({ currentProject: data, isLoading: false })
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load project',
        isLoading: false,
      })
    }
  },

  createProject: async (payload) => {
    set({ error: null })
    const project = await api.post<Project>('/projects', payload)
    set({ projects: [...get().projects, project] })
    return project
  },

  updateProject: async (id, payload) => {
    set({ error: null })
    const updated = await api.patch<Project>(`/projects/${id}`, payload)
    set({
      projects: get().projects.map((p) => (p.id === id ? updated : p)),
      currentProject:
        get().currentProject?.id === id
          ? { ...get().currentProject!, ...updated }
          : get().currentProject,
    })
  },

  deleteProject: async (id) => {
    await api.delete(`/projects/${id}`)
    set({
      projects: get().projects.filter((p) => p.id !== id),
      currentProject:
        get().currentProject?.id === id ? null : get().currentProject,
    })
  },

  clearCurrentProject: () => set({ currentProject: null }),
  clearError: () => set({ error: null }),
}))
