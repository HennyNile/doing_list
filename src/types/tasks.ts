export type TaskStatus = 'active' | 'blocked' | 'paused' | 'done'

export type TaskPriority = 'low' | 'medium' | 'high'

export type TaskFilter = 'all' | TaskStatus

export type SortOption = 'manual' | 'focus' | 'updatedAt' | 'priority'

export type TaskStepStatus = 'current' | 'pending' | 'done'

export interface TaskNote {
  id: string
  content: string
  createdAt: string
}

export interface TaskStep {
  id: string
  title: string
  status: TaskStepStatus
  createdAt: string
  completedAt?: string
}

export interface ParallelTask {
  id: string
  title: string
  focusNow: string
  nextStep: string
  tags: string[]
  priority: TaskPriority
  status: TaskStatus
  isPrimaryFocus: boolean
  blockedReason?: string
  steps?: TaskStep[]
  notes: TaskNote[]
  createdAt: string
  updatedAt: string
  completedAt?: string
}

export const statusMeta: Record<TaskStatus, { label: string; tone: string }> = {
  active: { label: '推进中', tone: 'text-cyan-200 bg-cyan-500/10 border-cyan-400/30' },
  blocked: { label: '卡住了', tone: 'text-amber-200 bg-amber-500/10 border-amber-400/30' },
  paused: { label: '已暂停', tone: 'text-slate-200 bg-slate-500/10 border-slate-400/30' },
  done: { label: '已完成', tone: 'text-emerald-200 bg-emerald-500/10 border-emerald-400/30' },
}

export const priorityMeta: Record<TaskPriority, { label: string; tone: string }> = {
  low: { label: '低', tone: 'text-slate-300' },
  medium: { label: '中', tone: 'text-sky-200' },
  high: { label: '高', tone: 'text-rose-200' },
}
